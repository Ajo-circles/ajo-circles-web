import type { Metadata } from 'next';

import { CreateCircleForm } from './create-circle-form';

export const metadata: Metadata = { title: 'Start a circle' };

export default function NewCirclePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 sm:text-3xl">Start a savings circle</h1>
        <p className="mt-1 max-w-2xl text-stone-600">
          Set the terms once. The Soroban contract holds the money, enforces the schedule and pays
          each member in turn, so nobody has to be the trusted collector.
        </p>
      </div>
      <CreateCircleForm />
    </div>
  );
}
