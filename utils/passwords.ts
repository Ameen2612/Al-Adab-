import 'server-only'

import { randomInt } from 'crypto'

// No 0/O, 1/l/I: these passwords are read off a printed slip or a screen.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generatePassword(length = 10): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += ALPHABET[randomInt(ALPHABET.length)]
  }
  return out
}

// What a server action hands back so the screen can show it once.
export type IssuedLogin = {
  name: string
  email: string
  password: string
}
