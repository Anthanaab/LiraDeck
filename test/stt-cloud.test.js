import test from 'node:test'
import assert from 'node:assert/strict'
import { transcribeCloud } from '../src/main/stt-cloud.js'
import { float32ToWav } from '../src/renderer/src/lib/mic.js'
import { dictate, localMic } from '../src/renderer/src/lib/dictation.js'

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
    assert(!localMic(settings.stt))
    assert.equal(await transcribeCloud(audio, settings, true), 'test')
  }
  assert.equal(calls, 4)
  assert(localMic({}))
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
