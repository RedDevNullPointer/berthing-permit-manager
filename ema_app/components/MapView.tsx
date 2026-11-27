import React from 'react';
import { View, Image, StyleSheet, Pressable, Alert } from 'react-native';
import { Coordinate } from '../libraries/Coordinate';

/**
 * Displays a simple map represented by an image, with markers on it.
 * 
 * We use this approach as typical map components are require access to 
 * online services. They  need an API key and which requires users to sign up.
 * There is often a cost associated with using these services. As such they 
 * are not suitable for use in a teaching context as they may not be accessible
 * to all students.
 * 
 * Of course... you may want to consider if this is the best approach for the 
 * scenario you are working on.
 * 
 * @interface Marker
 * @property {number} latitude   the latitude of the marker
 * @property {number} longitude  the longitude of the marker
 * @property {string} name      the title of the marker
 * 
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson
 */

/**
 * The props for the MapView component.
 * 
 * @interface MapViewProps
 * @property {Coordinate} markers  the markers to display on the map
 * @property {any} mapImage      the image of the map, this can be a URL or require
 * @property {number} north      the northernmost latitude of the map
 * @property {number} south      the southernmost latitude of the map
 * @property {number} west       the westernmost longitude of the map
 * @property {number} east       the easternmost longitude of the map
 * 
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson
 */
export interface MapViewProps {
  markers: Coordinate[];
  mapImage: any; // You can use require or a URL for the image
  north: number;
  south: number;
  west: number;
  east: number;
  onPress?: (marker: Coordinate | undefined) => void;
}

/**
 * A component that displays a map with markers. The map is an image and the markers are positioned
 * on the image using latitude and longitude coordinates.
 * 
 * The map is displayed as a square, so the aspect ratio of the map image may be distorted.
 * Both the image, and the latitude and longitude coordinates are scaled to fit the square.
 * 
 * @param param0 
 * @returns 
 * 
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson
 */
const MapView: React.FC<MapViewProps> = ({ markers, mapImage, north, south, west, east, onPress }: MapViewProps) => {

  // The width and height of the map image are set here. This will mean that the
  // aspect ratio of the image may be distorted. Note. they are currently hard
  // coded to 400 x 300 pixels in the StyleSheet as well.
  const mapWidth = 400;
  const mapHeight = 300;

  // Calculate scaling factors
  const latScale = mapHeight / (north - south);
  const lonScale = mapWidth / (east - west);

  // Call the onPress callback function if it is defined when a marker is clicked/pressed
  const handleMarkerPress = (marker: Coordinate | undefined) => {
    // both the onPress fundtion and the marker must be defined
    if (onPress && marker) onPress(marker);
  };

  // Calculate the pixel coordinates of a latitude and longitude relative to the map image
  const getPixelCoordinates = (latitude: number, longitude: number) => {
    const x = (longitude - west) * lonScale;
    const y = (north - latitude) * latScale;
    return { x, y };
  };

  return (
    <View style={styles.mapContainer}>
      <Image source={mapImage} style={styles.mapImage} />
      {
      // The following code acts as a for each loop, to add each of the markers to the map in turn.
      // Markers are a Pressable component, which means they can be clicked on. It works like
      // a button, but without the styling. 

      markers.map((marker: Coordinate, index) => {
        // turn the latitude and longitude into pixel coordinates
        const { x, y } = getPixelCoordinates(marker.latitude, marker.longitude);
        // position the marker on the map
        return (
          <Pressable
            key={index}
            style={[styles.marker, { top: y, left: x }]}
            onPress={() => handleMarkerPress(marker)}
          />
        );
      })
      
      }
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
  },
  mapImage: {
    width: 400,
    height: 300,
  },
  marker: {
    position: 'absolute',
    width: 15,
    height: 15,
    backgroundColor: 'blue',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default MapView;
