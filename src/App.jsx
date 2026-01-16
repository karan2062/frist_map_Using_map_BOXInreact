import React from 'react'
import { useRef, useEffect, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import './App.css'


const Inital_Center = [83.46571548168232, 27.618888188957378];
const Inital_Zoom = 10.12;

// Define 9 points near the initial center with different colors
const nearbyPoints = [
  { coords: [83.47, 27.62], color: '#FF0000', name: 'Agent 1' }, // Red
  { coords: [83.46, 27.63], color: '#00FF00', name: 'Agent 2' }, // Green
  { coords: [83.48, 27.61], color: '#0000FF', name: 'Agent 3' }, // Blue
  { coords: [83.45, 27.60], color: '#FFFF00', name: 'Agent 4' }, // Yellow
  { coords: [83.49, 27.64], color: '#FF00FF', name: 'Agent 5' }, // Magenta
  { coords: [83.44, 27.59], color: '#00FFFF', name: 'Agent 6' }, // Cyan
  { coords: [83.50, 27.65], color: '#FFA500', name: 'Agent 7' }, // Orange
  { coords: [83.43, 27.58], color: '#800080', name: 'Agent 8' }, // Purple
  { coords: [83.51, 27.66], color: '#FFC0CB', name: 'Agent 9' }  // Pink
];
const App = () => {
  const mapRef = useRef();
  const mapContainerRef = useRef();
  const [currentLocation, setCurrentLocation] = useState(null);

  const [center, setCenter] = useState(Inital_Center)
  const [zoom, setZoom] = useState(Inital_Zoom)

  useEffect(() => {
    mapboxgl.accessToken = 'pk.eyJ1IjoibmlyYWpyYSIsImEiOiJja2Z0bnFmaHYwb24zMnJtbm84eGJsZXJ0In0.oeL6Rm84ZH4FSm0Za2frEQ'

    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: center,
      zoom: zoom,
      pitch: 60,
      bearing: 41
    });

    // Add 3D terrain and buildings
    mapRef.current.on('load', () => {
      // Add terrain
      mapRef.current.addSource('mapbox-dem', {
        'type': 'raster-dem',
        'url': 'mapbox://mapbox.mapbox-terrain-dem-v1',
        'tileSize': 512,
        'maxzoom': 14
      });
      mapRef.current.setTerrain({ 'source': 'mapbox-dem', 'exaggeration': 1.5 });

      // Add 3D buildings
      mapRef.current.addLayer({
        'id': '3d-buildings',
        'source': 'composite',
        'source-layer': 'building',
        'filter': ['==', 'extrude', 'true'],
        'type': 'fill-extrusion',
        'minzoom': 15,
        'paint': {
          'fill-extrusion-color': '#aaa',
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15,
            0,
            15.05,
            ['get', 'height']
          ],
          'fill-extrusion-base': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15,
            0,
            15.05,
            ['get', 'min_height']
          ],
          'fill-extrusion-opacity': 0.6
        }
      });

      // Add nearby points markers
      nearbyPoints.forEach((point, index) => {
        const marker = new mapboxgl.Marker({
          color: point.color,
          scale: 1.0
        })
        .setLngLat(point.coords)
        .addTo(mapRef.current);

        // Random availability for demo (alternates for visual variety)
        const isAvailable = index % 2 === 0; // Even indices available, odd not
        const buttonText = isAvailable ? 'Available' : 'Not Available';
        const buttonColor = isAvailable ? '#28a745' : '#6c757d'; // Green or grey

        // Create custom HTML popup
        const popupContent = `
          <div style="
            padding: 15px;
            min-width: 200px;
            background: ${index % 2 === 0 ? '#ffe6e6' : '#e6ffe6'};
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          ">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <strong style="font-size: 16px; color: #333;">${point.name}</strong>
              <button style="
                background: ${buttonColor};
                color: white;
                border: none;
                padding: 5px 10px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
              ">${buttonText}</button>
            </div>
            <div style="font-size: 12px; color: #666; border-top: 1px solid #ddd; padding-top: 8px;">
              <div>Lng: ${point.coords[0].toFixed(6)}</div>
              <div>Lat: ${point.coords[1].toFixed(6)}</div>
            </div>
          </div>
        `;

        // Add popup with custom HTML
        const popup = new mapboxgl.Popup({ 
          offset: 25,
          maxWidth: 'none'
        })
          .setHTML(popupContent);
        marker.setPopup(popup);
      });
    });

    mapRef.current.on('move', () => {
      //get the current center coordinates and zoom level from the map
      const MapCenter = mapRef.current.getCenter();
      const MapZoom = mapRef.current.getZoom();
      //update state
      setCenter([MapCenter.lng, MapCenter.lat]);
      setZoom(MapZoom);
    })
    return () => {
      mapRef.current.remove();
    }
  }, []);

  const handleReset = () => {
    mapRef.current.flyTo({
      center: Inital_Center,
      zoom: Inital_Zoom
    })
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          
          // Create a marker at current location
          const marker = new mapboxgl.Marker({
            color: '#FF0000', // Red marker
            scale: 1.2
          })
          .setLngLat([longitude, latitude])
          .addTo(mapRef.current);

          // Fly to the location
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 16,
            pitch: 60
          });

          // Add popup to marker
          const popup = new mapboxgl.Popup({ offset: 25 })
            .setText('You are here!');
          marker.setPopup(popup);
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please check your browser permissions.');
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  }
  return (
    <>
      <div className='sidebar'>
        Longitude:{center[0].toFixed(4)} Latitude:{center[1].toFixed(4)} Zoom:{zoom.toFixed(2)}
      </div>
      <button className='reset-button' type="button" onClick={handleReset}>Reset</button>
      <button 
        className='location-button' 
        type="button" 
        onClick={getCurrentLocation}
        style={{
          position: 'absolute',
          top: '80px',
          zIndex: 1,
          left: '12px',
          padding: '8px 12px',
          borderRadius: '6px',
          cursor: 'pointer',
          backgroundColor: '#007cbf',
          color: 'white',
          border: 'none',
          fontSize: '14px'
        }}
      >
        📍 My Location
      </button>
      <div id='map-container' ref={mapContainerRef} />
    </>
  )
}

export default App