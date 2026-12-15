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
import { GateStaffView } from './components/GateStaffView';
import { Footer, Navbar, ToastStack } from './components/Layout';
import { MyTicketsView } from './components/MyTicketsView';
import { OrganizerPortalView } from './components/OrganizerPortalView';
import { TransactionsView } from './components/TransactionsView';
import { TixChainProvider, useTixChain } from './context/TixChainContext';

const TixChainShell: React.FC = () => {
  const { route } = useTixChain();

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] text-[#1a1c1b]">
      <Navbar />
      <main className="flex-1 pt-16">
        {route === 'explore' && <ExploreEventsView />}
        {route === 'details' && <EventDetailsView />}
        {route === 'checkout' && <CheckoutView />}
        {route === 'my-tickets' && <MyTicketsView />}
        {route === 'transactions' && <TransactionsView />}
        {route === 'profile' && <CustomerProfileView />}
        {route === 'organizer' && <OrganizerPortalView />}
        {route === 'gate-staff' && <GateStaffView />}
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
