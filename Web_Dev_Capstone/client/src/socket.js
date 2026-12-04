import { io } from 'socket.io-client'
import { API_URL, getAuth } from './api'

let socket = null

// Ek hi socket poori app mein share hota hai.
export function getSocket() {
  if (!socket) {
    socket = io(API_URL, {
      // function ke roop mein auth: har reconnect par taaza token jaata hai
      auth: (cb) => cb({ token: getAuth()?.token }),
      transports: ['websocket', 'polling'],
    })
  }
  return socket
}

// Login/logout ke baad socket naye token ke saath dobara connect hona chahiye
export function resetSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
