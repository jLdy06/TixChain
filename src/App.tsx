/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthView } from './components/AuthView';
import { CheckoutView } from './components/CheckoutView';
import { CustomerProfileView } from './components/CustomerProfileView';
import { EventDetailsView } from './components/EventDetailsView';
import { ExploreEventsView } from './components/ExploreEventsView';
import { Footer } from './components/Footer';
import { MyTicketsView } from './components/MyTicketsView';
import { Navbar } from './components/Navbar';
import { OrganizerPortalView } from './components/OrganizerPortalView';
import { ToastStack } from './components/ToastStack';
import { TixChainProvider, useTixChain } from './context/TixChainContext';

const TixChainShell: React.FC = () => {
  const { route } = useTixChain();

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] text-[#1a1c1b]">
      <Navbar />
      <main className={route === 'organizer' ? 'flex-1' : 'flex-1 pt-20'}>
        {route === 'explore' && <ExploreEventsView />}
        {route === 'details' && <EventDetailsView />}
        {route === 'checkout' && <CheckoutView />}
        {route === 'my-tickets' && <MyTicketsView />}
        {route === 'profile' && <CustomerProfileView />}
        {route === 'organizer' && <OrganizerPortalView />}
        {route === 'auth' && <AuthView />}
      </main>
      <Footer />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <TixChainProvider>
      <TixChainShell />
    </TixChainProvider>
  );
}
