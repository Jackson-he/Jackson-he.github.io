<template>
  <main class="game-page">
    <iframe
      class="game-frame"
      src="/projects/vesper-broomflight/game.html"
      title="暮星堡扫帚飞行游戏"
      allow="fullscreen; autoplay"
      allowfullscreen
    />
  </main>
</template>

<style scoped>
.game-page {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #101324;
}

.game-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #101324;
}
</style>
