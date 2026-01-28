// 3D Animations for Portfolio Website

// Three.js initialization for hero section
function init3DHero() {
    const canvas = document.getElementById('hero-3d-canvas');
    if (!canvas) return;
    
    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121212);
    
    // Camera setup
    const camera = new THREE.PerspectiveCamera(75, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
    camera.position.z = 5;
    
    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ 
        canvas: canvas,
        antialias: true,
        alpha: true
    });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0x6C63FF, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
    
    // Create geometric shapes
    const geometry1 = new THREE.IcosahedronGeometry(1, 0);
    const geometry2 = new THREE.TorusKnotGeometry(0.8, 0.3, 100, 16);
    const geometry3 = new THREE.OctahedronGeometry(0.6, 0);
    
    // Materials with gradient effect
    const material1 = new THREE.MeshPhongMaterial({ 
        color: 0x6C63FF,
        shininess: 100,
        transparent: true,
        opacity: 0.8
    });
    
    const material2 = new THREE.MeshPhongMaterial({ 
        color: 0xFF6584,
        shininess: 100,
        transparent: true,
        opacity: 0.8
    });
    
    const material3 = new THREE.MeshPhongMaterial({ 
        color: 0x36D1DC,
        shininess: 100,
        transparent: true,
        opacity: 0.8
    });
    
    // Create meshes
    const mesh1 = new THREE.Mesh(geometry1, material1);
    const mesh2 = new THREE.Mesh(geometry2, material2);
    const mesh3 = new THREE.Mesh(geometry3, material3);
    
    // Position meshes
    mesh1.position.x = -2.5;
    mesh2.position.x = 0;
    mesh3.position.x = 2.5;
    
    // Add to scene
    scene.add(mesh1);
    scene.add(mesh2);
    scene.add(mesh3);
    
    // Mouse interaction variables
    let mouseX = 0;
    let mouseY = 0;
    let targetRotationX = 0;
    let targetRotationY = 0;
    
    // Handle mouse movement
    document.addEventListener('mousemove', (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = (event.clientY / window.innerHeight) * 2 - 1;
        targetRotationY = mouseX * 0.5;
        targetRotationX = mouseY * 0.5;
    });
    
    // Animation loop
    const animate = () => {
        requestAnimationFrame(animate);
        
        // Smooth rotation towards target
        mesh1.rotation.x += (targetRotationX - mesh1.rotation.x) * 0.05;
        mesh1.rotation.y += (targetRotationY - mesh1.rotation.y) * 0.05;
        
        mesh2.rotation.x += (targetRotationX - mesh2.rotation.x) * 0.05;
        mesh2.rotation.y += (targetRotationY - mesh2.rotation.y) * 0.05;
        
        mesh3.rotation.x += (targetRotationX - mesh3.rotation.x) * 0.05;
        mesh3.rotation.y += (targetRotationY - mesh3.rotation.y) * 0.05;
        
        // Continuous rotation
        mesh1.rotation.z += 0.005;
        mesh2.rotation.z -= 0.003;
        mesh3.rotation.y += 0.002;
        
        // Float animation
        const time = Date.now() * 0.001;
        mesh1.position.y = Math.sin(time * 0.5) * 0.3;
        mesh2.position.y = Math.sin(time * 0.5 + 1) * 0.3;
        mesh3.position.y = Math.sin(time * 0.5 + 2) * 0.3;
        
        renderer.render(scene, camera);
    };
    
    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = canvas.clientWidth / canvas.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    });
    
    // Start animation
    animate();
    
    return { scene, camera, renderer };
}

// Initialize 3D effects when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Initialize 3D hero scene
    init3DHero();
    
    // Initialize orbital system interactions
    initOrbitalInteractions();
    
    // Initialize floating shapes animation
    initFloatingShapes();
});

// Orbital system interactions
function initOrbitalInteractions() {
    const orbitalItems = document.querySelectorAll('.orbital-item');
    
    orbitalItems.forEach(item => {
        item.addEventListener('mouseenter', function() {
            const skill = this.getAttribute('data-skill');
            
            // Create tooltip
            const tooltip = document.createElement('div');
            tooltip.className = 'orbital-tooltip';
            tooltip.textContent = skill;
            tooltip.style.position = 'absolute';
            tooltip.style.background = 'rgba(0, 0, 0, 0.8)';
            tooltip.style.color = 'white';
            tooltip.style.padding = '5px 10px';
            tooltip.style.borderRadius = '4px';
            tooltip.style.fontSize = '0.8rem';
            tooltip.style.zIndex = '1000';
            tooltip.style.pointerEvents = 'none';
            
            // Position tooltip
            const rect = this.getBoundingClientRect();
            tooltip.style.top = `${rect.top - 30}px`;
            tooltip.style.left = `${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px`;
            
            document.body.appendChild(tooltip);
            
            // Add glow effect
            this.style.boxShadow = '0 0 20px rgba(108, 99, 255, 0.8)';
        });
        
        item.addEventListener('mouseleave', function() {
            // Remove tooltip
            const tooltip = document.querySelector('.orbital-tooltip');
            if (tooltip) tooltip.remove();
            
            // Remove glow effect
            this.style.boxShadow = 'var(--shadow)';
        });
    });
}

// Floating shapes animation
function initFloatingShapes() {
    const shapes = document.querySelectorAll('.floating-shape');
    
    shapes.forEach((shape, index) => {
        // Randomize animation delay and duration
        const delay = index * 2;
        const duration = 6 + Math.random() * 4;
        
        shape.style.animationDelay = `${delay}s`;
        shape.style.animationDuration = `${duration}s`;
        
        // Add interactive effect on mouse move
        document.addEventListener('mousemove', (e) => {
            const mouseX = e.clientX / window.innerWidth;
            const mouseY = e.clientY / window.innerHeight;
            
            // Calculate distance from mouse
            const rect = shape.getBoundingClientRect();
            const shapeX = rect.left + rect.width / 2;
            const shapeY = rect.top + rect.height / 2;
            const distance = Math.sqrt(
                Math.pow(e.clientX - shapeX, 2) + 
                Math.pow(e.clientY - shapeY, 2)
            );
            
            // If mouse is close, move shape away
            if (distance < 100) {
                const moveX = (shapeX - e.clientX) / 20;
                const moveY = (shapeY - e.clientY) / 20;
                
                shape.style.transform = `translate(${moveX}px, ${moveY}px)`;
            }
        });
    });
}