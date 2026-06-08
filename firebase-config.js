import { initializeApp } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";

// La configuración exacta de tu nuevo proyecto
const firebaseConfig = {
  apiKey: "AIzaSyCIKgmeITLXWZsYbGNSL6_ShJwjsyaJCqI",
  authDomain: "flor-proyecto.firebaseapp.com",
  projectId: "flor-proyecto",
  storageBucket: "flor-proyecto.firebasestorage.app",
  messagingSenderId: "50459747446",
  appId: "1:50459747446:web:c52306e4e842bf0efbab57",
  measurementId: "G-42WLQT365L"
};

// Inicializamos la app con el SDK
const app = initializeApp(firebaseConfig);

// Exportamos la base de datos para que la use tu script.js
export const db = getFirestore(app);