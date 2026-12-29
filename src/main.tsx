import { render } from 'preact';
import './ui/style.css';
import { App } from './ui/app.tsx';
import { startDpad } from './ui/dpad.ts';
import { isReceiver, isTv } from './ui/env.ts';
import { get } from './store.ts';
import { startSync } from './sync.ts';
import { startSnaps } from './snaps.ts';
import { startAlerts } from './alerts.ts';
import { native } from './tv/link.ts';

if (isTv) startDpad();
if (isReceiver) document.documentElement.classList.add('receiver');
if (native && get().settings.castId) native.setCastId?.(get().settings.castId);
startAlerts(); startSync(); if (!isReceiver) startSnaps();
render(<App />, document.getElementById('app')!);
if ('serviceWorker' in navigator && import.meta.env.PROD && !__SINGLE__ && !native && isSecureContext && location.protocol.startsWith('http')) void navigator.serviceWorker.register('./sw.js').then((r) => r.update()).catch(() => {});
