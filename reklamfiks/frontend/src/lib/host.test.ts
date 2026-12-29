import { expect, it } from 'vitest'
import { isPrivateHost } from './host'

it('knows when a link would only work at home', () => {
  for (const host of ['localhost', '127.0.0.1', '192.168.1.20', '10.0.0.5', '172.16.0.1', '172.31.9.9', '[::1]', 'macbook.local']) expect(isPrivateHost(host), host).toBe(true)
  for (const host of ['reklamfiks.example', '172.32.0.1', '11.0.0.1', 'localhost.example.com', '10fingers.ch']) expect(isPrivateHost(host), host).toBe(false)
})
