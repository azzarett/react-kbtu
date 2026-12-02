import assert from 'node:assert/strict'
import test from 'node:test'

import { loginSchema, signupSchema } from '../src/features/auth/credentials.schema.ts'

const credentials = {
  email: 'student@example.com',
  password: 'Printroom1!',
  confirmation: 'Printroom1!',
}

test('signup trims email and accepts a matching password with at least eight characters, a number and a symbol', () => {
  const result = signupSchema.parse({ ...credentials, email: '  student@example.com  ' })
  assert.deepEqual(result, credentials)
})

test('signup rejects invalid email, nonmatching passwords and each missing password requirement', () => {
  for (const [details, message] of [
    [{ email: 'student' }, /valid email/i],
    [{ password: 'Short1!', confirmation: 'Short1!' }, /8 characters/i],
    [{ password: 'Printroom!', confirmation: 'Printroom!' }, /number/i],
    [{ password: 'Printroom1', confirmation: 'Printroom1' }, /special character/i],
    [{ confirmation: '' }, /confirm your password/i],
    [{ confirmation: 'Printroom2!' }, /passwords do not match/i],
  ]) {
    const result = signupSchema.safeParse({ ...credentials, ...details })
    assert.equal(result.success, false)
    assert.match(result.error.issues[0].message, message)
  }
})

test('login validates email and accepts existing Firebase passwords without applying new signup rules', () => {
  assert.equal(loginSchema.safeParse({ ...credentials, email: 'invalid-email' }).success, false)
  assert.equal(loginSchema.safeParse({ ...credentials, password: '' }).success, false)
  assert.equal(loginSchema.safeParse({ ...credentials, password: 'Legacy' }).success, true)
})
