/** Addresses that only this computer or this Wi-Fi knows. A shop owner could never open them. */
export const isPrivateHost = (hostname: string): boolean =>
  /^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]$|0\.0\.0\.0$)|\.local$/.test(hostname)

/** The private link of a pack. Empty when nobody else could open it. */
export const linkFor = (token: string): string => (isPrivateHost(location.hostname) ? '' : `${location.origin}/p/${token}`)
