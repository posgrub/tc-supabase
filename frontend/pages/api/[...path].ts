import { NextApiRequest, NextApiResponse } from 'next';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { path } = req.query;
  const pathString = Array.isArray(path) ? path.join('/') : path || '';
  // Forward the query string if present
  const queryString = req.url?.split('?')[1];
  const url = `${API_URL}/${pathString}${queryString ? `?${queryString}` : ''}`;

  // Debug logging to see if this route is being called for restaurant-settings
  console.log('=== CATCH-ALL API ROUTE ===');
  console.log('Path:', pathString);
  console.log('Request method:', req.method);
  console.log('Full URL:', req.url);
  console.log('Proxying request to:', url); // Debug log

  try {
    // Get authorization header (Next.js lowercases header names)
    const authHeader = req.headers.authorization || req.headers['authorization'];

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add authorization header if present
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }

    console.log('Request headers:', headers); // Debug log

    const response = await fetch(url, {
      method: req.method,
      headers,
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined,
    });

    // Get the content type from the response
    const contentType = response.headers.get('content-type');

    if (!response.ok) {
      // If the response is not ok, try to get error details
      const errorData = contentType?.includes('application/json') 
        ? await response.json()
        : await response.text();

      console.error('Backend error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData
      });

      return res.status(response.status).json({
        error: errorData.error || 'An error occurred while processing your request'
      });
    }

    // If the response is JSON, parse and return it
    if (contentType?.includes('application/json')) {
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // If not JSON, return the raw response
    const text = await response.text();
    return res.status(response.status).send(text);
  } catch (error) {
    console.error('Proxy error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 