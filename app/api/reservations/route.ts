import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const schema = z.object({
  productId: z.string(),
  warehouseId: z.string(),
  quantity: z.number().int().positive()
})

export async function POST(req: NextRequest) {
  const body = schema.safeParse(await req.json())
  if (!body.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }

  const { productId, warehouseId, quantity } = body.data

  try {
    const reservation = await prisma.$transaction(async (tx) => {
      const stock = await tx.$queryRaw<any[]>`
        SELECT * FROM "StockLevel"
        WHERE "productId" = ${productId}
        AND "warehouseId" = ${warehouseId}
        FOR UPDATE
      `

      if (!stock[0]) throw new Error('NOT_FOUND')

      const available = stock[0].total - stock[0].reserved
      if (available < quantity) throw new Error('INSUFFICIENT_STOCK')

      await tx.stockLevel.update({
        where: {
          productId_warehouseId: { productId, warehouseId }
        },
        data: { reserved: { increment: quantity } }
      })

      return tx.reservation.create({
        data: {
          productId,
          warehouseId,
          quantity,
          status: 'PENDING',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000)
        }
      })
    })

    return NextResponse.json(reservation, { status: 201 })

  } catch (e: any) {
    if (e.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json(
        { error: 'Not enough stock available' },
        { status: 409 }
      )
    }
    if (e.message === 'NOT_FOUND') {
      return NextResponse.json(
        { error: 'Product or warehouse not found' },
        { status: 404 }
      )
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}