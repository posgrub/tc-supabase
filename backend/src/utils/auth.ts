import { pool } from '../db';

/**
 * Checks if a restaurant belongs to a specific company
 * @param restaurantId - The ID of the restaurant to check
 * @param companyId - The ID of the company to check against
 * @returns Promise<boolean> - True if the restaurant belongs to the company, false otherwise
 */
export const checkCompanyAccess = async (restaurantId: number, companyId: number): Promise<boolean> => {
  try {
    const result = await pool.query(
      `SELECT EXISTS (
        SELECT 1 
        FROM restaurants 
        WHERE restaurant_id = $1 
        AND company_id = $2
      )`,
      [restaurantId, companyId]
    );

    return result.rows[0].exists;
  } catch (error) {
    console.error('Error checking company access:', error);
    return false;
  }
}; 