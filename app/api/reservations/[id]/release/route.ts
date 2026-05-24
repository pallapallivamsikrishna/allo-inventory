import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(
  _: Request,
  { params }: { params: { id: string } }
) {
  const reservation = await prisma.reservation.findUnique({
    where: { id: params.id }
  })

  if (!reservation || reservation.status !== 'PENDING') {
    return NextResponse.json({ error: 'Reservation not found' }, { status: 404 })
  }

  await prisma.$transaction([
    prisma.reservation.update({
      where: { id: params.id },
      data: { status: 'RELEASED' }
    }),
    prisma.stockLevel.update({
      where: {
        productId_warehouseId: {
          productId: reservation.productId,
          warehouseId: reservation.warehouseId
        }
      },
      data: {
        reserved: { decrement: reservation.quantity }
      }
    })
  ])

  return NextResponse.json({ success: true })
}