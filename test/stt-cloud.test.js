import test from 'node:test'
import assert from 'node:assert/strict'
import { transcribeCloud } from '../src/main/stt-cloud.js'
import { float32ToWav } from '../src/renderer/src/lib/mic.js'
import { dictate, micReady, noService } from '../src/renderer/src/lib/dictation.js'
import { onlineStt } from '../src/shared/stt.js'

test('Micro · les services utilisent le modèle enregistré et reçoivent uniquement la prise de parole', async (t) => {
  const audio = float32ToWav(new Float32Array(4000))
  const settings = {
    apiKeys: { openai: 'test', openrouter: 'test' },
    stt: {
      groqKey: 'test',
      customKey: 'test',
      customUrl: 'https://example.invalid/v1',
      cloudModel: 'test-model',
      language: 'french'
    }
  }
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    calls++
    const { provider } = settings.stt
    assert(request.signal)
    if (provider === 'openrouter') {
      const body = JSON.parse(request.body)
      assert.equal(body.model, 'test-model')
      assert.equal(body.messages.length, 1)
      assert.equal(body.messages[0].content[1].input_audio.data, Buffer.from(audio).toString('base64'))
      return Response.json({ choices: [{ message: { content: '  test  ' } }] })
    }
    const form = request.body
    assert.equal(form.get('model'), 'test-model')
    assert.equal(form.get('language'), 'fr')
    assert.equal(form.get('file').size, audio.byteLength)
    assert.deepEqual([...form.keys()], ['file', 'model', 'language', 'response_format'])
    return Response.json({ text: '  test  ' })
  })
  for (const provider of ['groq', 'openai', 'custom', 'openrouter']) {
    settings.stt.provider = provider
    assert(micReady(settings.stt))
    assert.equal(await transcribeCloud(audio, settings, true), 'test')
  }
  assert.equal(calls, 4)
  assert.equal(await dictate(new Float32Array(4000), settings.stt, { current: () => false }), '')
})

test('Micro · pas de repli ni de contenu brut du service en cas de refus', async (t) => {
  const settings = { stt: { provider: 'groq' } }
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('private response', { status: 403 })
  )
  await assert.rejects(transcribeCloud(new ArrayBuffer(16), settings, true), /manquante/)
  assert.equal(fetch.mock.callCount(), 0)
  settings.stt.groqKey = 'test'
  await assert.rejects(
    transcribeCloud(new ArrayBuffer(16), settings, true),
    (e) => /403/.test(e.message) && !/private response/.test(e.message)
  )
  assert.equal(fetch.mock.callCount(), 1)
})

test('Micro · les réglages de l’ancien Whisper local demandent un choix, sans service imposé', async () => {
  const keys = { groqKey: 'gardée', language: 'french', globalKey: 'F4' }
  const old = { sttPrefetched: true, stt: { ...keys, provider: 'local', model: 'Xenova/whisper-base', acceleration: 'auto' } }
  const next = onlineStt(old)
  assert.deepEqual(next, { stt: { ...keys, provider: '' }, sttNotice: true })
  // Avant l’arrivée des services en ligne, seul le modèle était enregistré.
  assert.equal(onlineStt({ stt: { model: 'Xenova/whisper-tiny' } }).sttNotice, true)
  // « Plus tard » reste mémorisé, et une installation neuve n’affiche aucun bandeau.
  assert.equal(onlineStt({ ...next, sttNotice: false }).sttNotice, false)
  assert.equal(onlineStt({ stt: { provider: '' } }).sttNotice, false)
  for (const stt of [next.stt, {}, undefined, { provider: 'local' }, { provider: 'toString' }]) {
    assert(!micReady(stt))
    await assert.rejects(dictate(new Float32Array(4000), stt), { message: noService })
  }
})

test('Micro · un service en ligne déjà choisi reste inchangé', () => {
  const stt = { provider: 'groq', groqKey: 'test', cloudModel: 'test-model' }
  const settings = onlineStt({ stt: { ...stt, model: 'Xenova/whisper-base', acceleration: 'gpu' } })
  assert.deepEqual(settings, { stt })
})
