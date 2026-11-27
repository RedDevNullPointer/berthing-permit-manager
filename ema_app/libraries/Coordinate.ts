/**
 * Interface for a coordinate
 * 
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson 
 * 
 * @export  
 * @interface Coordinate
 * @param latitude  the latitude of the coordinate
 * @param longitude the longitude of the coordinate
 * @param name      the name of the coordinate
 */
export interface Coordinate {
    latitude: number;
    longitude: number;
    name: string;
}