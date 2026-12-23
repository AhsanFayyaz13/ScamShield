import './ui/styles.css';
import { loadModels, type Models } from './model/load';
import { mountChecker } from './ui/page';

const app = document.getElementById('app');
if (app) {
  // Show the page at once; trained weights are added when (and if) they arrive.
  const models: Models = {};
  mountChecker(app, models);
  void loadModels().then((loaded) => Object.assign(models, loaded));
}
