/**
 * Main entry point - initializes all systems
 */
(function () {
    // Wait for DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }

    function bootstrap() {
        // Initialize Three.js scene and game engine
        Game.init();

        // Initialize UI
        UI.init();

        console.log('Land Builder initialized');
    }
})();
