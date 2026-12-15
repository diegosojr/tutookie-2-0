import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/fraunces/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/forms.css'
import './styles/home.css'
import './styles/catalog.css'
import './styles/product.css'
import './styles/auth.css'
import './styles/admin.css'
import './styles/product-form.css'
import './styles/store.css'
import './styles/category-nav.css'
import './styles/shop.css'
import './styles/admin-shop.css'
import { AuthProvider } from './contexts/AuthProvider.jsx'
import { CartProvider } from './contexts/CartProvider.jsx'
import { StoreProvider } from './contexts/StoreProvider.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)