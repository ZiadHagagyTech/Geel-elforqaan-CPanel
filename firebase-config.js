// ضع بيانات إعدادات مشروع Firebase الخاص بك هنا
const firebaseConfig = {
  apiKey: "AIzaSyBZqbKBoXkzr1gumuLfBEAZRs0h7YKo3nk",
  authDomain: "fwatery---geel-elforqan.firebaseapp.com",
  databaseURL: "https://fwatery---geel-elforqan-default-rtdb.firebaseio.com",
  projectId: "fwatery---geel-elforqan",
  storageBucket: "fwatery---geel-elforqan.firebasestorage.app",
  messagingSenderId: "597565182642",
  appId: "1:597565182642:web:76feaf9642123ce9226fab"
};
// تهيئة Firebase
firebase.initializeApp(firebaseConfig);
// يمكن استخدام قاعدة البيانات عبر: firebase.database()