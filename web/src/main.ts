import './ui/styles.css';
import { mountChecker } from './ui/page';

const app = document.getElementById('app');
if (app) mountChecker(app);
