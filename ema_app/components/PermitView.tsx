/*
 * A React Native component to view a berthingPermit. This implementation
 * has a text view for the start and end time of the permit, the location
 * of the permit and the ticket identifier, and now a QR code.
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson
 * [Your Name/Date] Added QR Code display.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native'; // Removed unused 'Button' import
import QRCode from 'react-native-qrcode-svg';        // QRCode is imported
import { BerthingPermit } from '../libraries/BerthingPermit';

export interface PermitViewProps {
  permit?: BerthingPermit;
}

const PermitView: React.FC<PermitViewProps> = ({ permit }: PermitViewProps) => {
  if (!permit) {
    return (
      <View style={styles.permitCard}> {/* Using a more descriptive style name */}
        <Text style={styles.detailText}>No permit information available.</Text>
      </View>
    );
  }

  // Assuming permit object has these properties.
  const { startTime, stopTime, location, ticket, booker } = permit;

  return (
    <View style={styles.permitCard}> {/* Changed style name */}
      <Text style={styles.title}>Berthing Permit</Text> {/* Added a title */}
      
      {/* Using more descriptive styles for details */}
      {booker && <Text style={styles.detailText}>Captain: {booker}</Text>}
      <Text style={styles.detailText}>Start: {new Date(startTime).toLocaleString()}</Text>
      <Text style={styles.detailText}>End: {new Date(stopTime).toLocaleString()}</Text>
      <Text style={styles.detailText}>Location: {location?.name || 'N/A'}</Text>
      <Text style={styles.detailText}>Ticket Identifier: {ticket || 'N/A'}</Text>

      {/* VVVVVV ADD THIS SECTION FOR THE QR CODE VVVVVV */}
      {ticket && ( // Only display QR code if a 'ticket' identifier exists
        <View style={styles.qrCodeContainer}>
          <QRCode
            value={ticket}          // Use the unique ticket identifier from your permit
            size={180}              // You can adjust the size
            backgroundColor="white" // Background of the QR square
            color="blue"           // Color of the QR pattern
          />
        </View>
      )}
      {/* ^^^^^^ END OF QR CODE SECTION ^^^^^^ */}
    </View>
  );
}

export default PermitView;

// Updated styles for better presentation
const styles = StyleSheet.create({
  permitCard: { // Renamed from 'container' for clarity, styled as a card
    backgroundColor: '#fff',
    padding: 20,
    marginVertical: 10, // Adds space if multiple permits are ever shown by App.tsx
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    width: '95%', // Or '90%' or as per your App.tsx stageContainer
    alignSelf: 'center', 
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.23,
    shadowRadius: 2.62,
    elevation: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
  },
  detailText: {
    fontSize: 16,
    marginBottom: 8, // Increased spacing a bit
    color: '#444',   // Slightly adjusted text color
  },
  qrCodeContainer: {
    alignItems: 'center', // Center the QR code within this View
    marginTop: 20,        // Space above the QR code
    marginBottom: 10,       // Space below the QR code
  },
});