import { BRAND } from '../utils/format'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <strong>{BRAND}</strong>
        <span>Web Development III capstone project. Built with React, Node, Express, MongoDB and Socket.IO.</span>
      </div>
    </footer>
  )
}
