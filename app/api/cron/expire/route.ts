import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  const expired = await prisma.reservation.findMany({
    where: {
      status: 'PENDING',
      expiresAt: { lt: new Date() }
    }
  })

  for (const r of expired) {
    await prisma.$transaction([
      prisma.reservation.update({
        where: { id: r.id },
        data: { status: 'RELEASED' }
      }),
      prisma.stockLevel.update({
        where: {
          productId_warehouseId: {
            productId: r.productId,
            warehouseId: r.warehouseId
          }
        },
        data: {
          reserved: { decrement: r.quantity }
        }
      })
    ])
  }

  return NextResponse.json({ released: expired.length })
}