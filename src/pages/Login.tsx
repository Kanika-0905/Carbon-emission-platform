import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function Login(){
  const nav = useNavigate()
  function submit(e:React.FormEvent){
    e.preventDefault()
    nav('/')
  }
  return (
    <div className="h-screen flex items-center justify-center">
      <div className="w-96 bg-white p-6 rounded shadow-sm">
        <h2 className="text-xl font-semibold">Welcome to ICOP</h2>
        <p className="text-sm text-gray-500">Predict. Optimize. Reduce.</p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input className="w-full p-2 border rounded" placeholder="Email" />
          <input className="w-full p-2 border rounded" placeholder="Password" />
          <button className="w-full p-2 bg-icop-green text-white rounded">Sign In</button>
        </form>
      </div>
    </div>
  )
}
