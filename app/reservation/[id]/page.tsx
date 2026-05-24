'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Reservation = {
  id: string
  quantity: number
  status: string
  expiresAt: string
  product: { name: string; price: number }
  warehouse: { name: string; location: string }
}

export default function ReservationPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [reservation, setReservation] = useState<Reservation | null>(null)
  const [timeLeft, setTimeLeft] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  useEffect(() => {
    fetch(`/api/reservations/${params.id}`)
      .then(res => res.json())
      .then(data => {
        setReservation(data)
        setLoading(false)
        const secondsLeft = Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000)
        setTimeLeft(secondsLeft)
      })
  }, [params.id])

  useEffect(() => {
    if (timeLeft <= 0) return
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [timeLeft])

  const handleConfirm = async () => {
    setActionLoading(true)
    const res = await fetch(`/api/reservations/${params.id}/confirm`, { method: 'POST' })
    if (res.status === 410) {
      setMessage({ text: 'Reservation expired! Cannot confirm.', type: 'error' })
      setActionLoading(false)
      return
    }
    setMessage({ text: 'Purchase confirmed! Thank you.', type: 'success' })
    setActionLoading(false)
    setTimeout(() => router.push('/'), 2000)
  }

  const handleCancel = async () => {
    setActionLoading(true)
    await fetch(`/api/reservations/${params.id}/release`, { method: 'POST' })
    setMessage({ text: 'Reservation cancelled.', type: 'error' })
    setActionLoading(false)
    setTimeout(() => router.push('/'), 2000)
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500 text-lg">Loading reservation...</p>
    </div>
  )

  if (!reservation) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-red-500 text-lg">Reservation not found.</p>
    </div>
  )

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

        {message && (
          <div className={`px-4 py-3 rounded-lg mb-6 text-sm font-medium ${
            message.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {message.text}
          </div>
        )}

        <div className="space-y-4 mb-6">
          <div className="flex justify-between">
            <span className="text-gray-500">Product</span>
            <span className="font-medium">{reservation.product.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Warehouse</span>
            <span className="font-medium">{reservation.warehouse.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Quantity</span>
            <span className="font-medium">{reservation.quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Total</span>
            <span className="font-bold text-indigo-600">₹{reservation.product.price}</span>
          </div>
        </div>

        <div className={`text-center py-4 rounded-xl mb-6 ${
          timeLeft > 60 ? 'bg-green-50' : 'bg-red-50'
        }`}>
          <p className="text-sm text-gray-500 mb-1">Time remaining</p>
          <p className={`text-4xl font-bold ${timeLeft > 60 ? 'text-green-600' : 'text-red-500'}`}>
            {timeLeft > 0 ? formatTime(timeLeft) : 'Expired'}
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCancel}
            disabled={actionLoading}
            className="flex-1 border border-gray-200 text-gray-700 px-4 py-3 rounded-xl font-medium hover:bg-gray-50 disabled:opacity-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={actionLoading || timeLeft === 0}
            className="flex-1 bg-indigo-600 text-white px-4 py-3 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {actionLoading ? 'Processing...' : 'Confirm Purchase'}
          </button>
        </div>
      </div>
    </main>
  )
}