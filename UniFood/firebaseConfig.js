
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// TODO: SDKs de Firebase que quieres usar
// https://firebase.google.com/docs/web/setup#available-libraries

// llaves aquí
const firebaseConfig = {
  apiKey: "AIzaSyDfFtOqJK-s8ycBtQWb3aje0Ecx7kSvzO4",
  authDomain: "unifood-4de21.firebaseapp.com",
  projectId: "unifood-4de21",
  storageBucket: "unifood-4de21.firebasestorage.app",
  messagingSenderId: "859515044553",
  appId: "1:859515044553:web:e6e26c123112817b570318",
  measurementId: "G-64QW7JGEPK"
};


const app = initializeApp(firebaseConfig);

// Para development builds, usar getAuth directamente
// AsyncStorage se configurará en builds de producción
// NOTA: La sesión no persistirá entre reinicios en development builds, pero funcionará
export const auth = getAuth(app);

// EXPORTA los servicios para usarlos en toda la app
export const db = getFirestore(app);
export const storage = getStorage(app);



