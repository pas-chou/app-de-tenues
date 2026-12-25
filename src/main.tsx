import { render } from 'preact';
import './ui/app.css';
import './ui/apparence';
import { App } from './ui/App';
import { listen, start } from './store/store';
import { registerWorker } from './pwa';

render(<App />, document.getElementById('app')!);
listen();
void start();
registerWorker();
