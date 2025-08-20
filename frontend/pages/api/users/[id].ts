import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  try {
    switch (req.method) {
      case 'GET':
        const user = await prisma.users.findUnique({
          where: { id: BigInt(id as string) },
          select: {
            id: true,
            user_email: true,
            address: true,
            phone: true,
            is_super_admin: true,
            created_at: true,
            updated_at: true
          }
        });

        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }

        // Convert BigInt to string for JSON serialization
        const serializedUser = {
          ...user,
          id: user.id.toString()
        };

        return res.status(200).json(serializedUser);

      case 'PUT':
        const { user_email, address, phone, is_super_admin } = req.body;
        const updatedUser = await prisma.users.update({
          where: { id: BigInt(id as string) },
          data: {
            user_email,
            address: address || '',
            phone: phone || '',
            is_super_admin: is_super_admin || false,
          },
          select: {
            id: true,
            user_email: true,
            address: true,
            phone: true,
            is_super_admin: true,
            created_at: true,
            updated_at: true
          }
        });

        // Convert BigInt to string for JSON serialization
        const serializedUpdatedUser = {
          ...updatedUser,
          id: updatedUser.id.toString()
        };

        return res.status(200).json(serializedUpdatedUser);

      case 'DELETE':
        await prisma.users.delete({
          where: { id: BigInt(id as string) }
        });
        return res.status(204).end();

      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error('Error in user API:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 