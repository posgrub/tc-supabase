import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    console.log('=== RESTAURANT SETTINGS API ROUTE ===');
    console.log('Received request for restaurant settings:', req.query.id);
    console.log('Request method:', req.method);
    console.log('Request headers:', req.headers);

    const { id } = req.query;
    const token = req.headers.authorization?.split(' ')[1];
    console.log('Token present:', !!token);
    console.log('Token length:', token?.length);

    // Forward the request to the backend
    const backendUrl = `${process.env.NEXT_PUBLIC_API_URL}/restaurant-settings/${id}`;
    console.log('Forwarding to backend URL:', backendUrl);
    
    const response = await fetch(backendUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: req.method === 'PUT' ? JSON.stringify(req.body) : undefined,
    });

    console.log('Backend response status:', response.status);
    console.log('Backend response headers:', Object.fromEntries(response.headers.entries()));
    
    const data = await response.json();
    console.log('Backend response data:', data);
    
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in restaurant settings API route:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
} 