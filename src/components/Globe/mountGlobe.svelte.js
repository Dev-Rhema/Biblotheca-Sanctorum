import { mount, unmount } from "svelte";
import Unisphere from "$lib";

export function mountGlobe(target, initialProps) {
  const props = $state(initialProps);
  const app = mount(Unisphere, { target, props });

  return {
    update: (next) => Object.assign(props, next),
    destroy: () => unmount(app),
  };
}
