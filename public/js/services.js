// Services Page - Service-first search
document.addEventListener('DOMContentLoaded', () => {
    const loadingState = document.getElementById('loadingState');
    const servicesGrid = document.getElementById('servicesGrid');
    const emptyState = document.getElementById('emptyState');
    const categoryTabs = document.getElementById('categoryTabs');

    let allServices = [];
    let currentCategory = 'all';

    // Check authentication and update nav
    updateAuthLink();

    // Load services
    loadServices();

    async function loadServices() {
        try {
            const data = await apiRequest('/salons/services/all');
            allServices = data.services;

            // Build category tabs
            buildCategoryTabs(data.categories);

            // Display services
            displayServices(allServices);

        } catch (error) {
            console.error('Error loading services:', error);
            loadingState.style.display = 'none';
            emptyState.style.display = 'block';
        }
    }

    function buildCategoryTabs(categories) {
        // Keep the "All Services" tab
        categories.forEach(cat => {
            const tab = document.createElement('button');
            tab.className = 'category-tab';
            tab.dataset.category = cat.category;
            tab.textContent = `${capitalizeFirst(cat.category)} (${cat.service_count})`;
            tab.addEventListener('click', () => filterByCategory(cat.category));
            categoryTabs.appendChild(tab);
        });

        // Add click handler for "All Services" tab
        categoryTabs.querySelector('[data-category="all"]').addEventListener('click', () => filterByCategory('all'));
    }

    function filterByCategory(category) {
        currentCategory = category;

        // Update active tab
        categoryTabs.querySelectorAll('.category-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.category === category);
        });

        // Filter and display
        const filtered = category === 'all'
            ? allServices
            : allServices.filter(s => s.category === category);

        displayServices(filtered);
    }

    function displayServices(services) {
        loadingState.style.display = 'none';

        if (services.length === 0) {
            servicesGrid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        servicesGrid.style.display = 'grid';

        const icons = {
            'haircut': '✂️',
            'grooming': '🪒',
            'facial': '💆',
            'spa': '🧖',
            'default': '💇'
        };

        servicesGrid.innerHTML = services.map(service => `
            <div class="service-card" onclick="findSalons('${encodeURIComponent(service.name)}')">
                <div class="service-icon">${icons[service.category] || icons.default}</div>
                <div class="service-category">${service.category || 'General'}</div>
                <div class="service-name">${service.name}</div>
                <div class="service-price">
                    Starting from <span>₹${Math.round(service.min_price)}</span>
                    ${service.max_price > service.min_price ? ` - ₹${Math.round(service.max_price)}` : ''}
                </div>
                <div class="service-meta">
                    <span class="salon-count">${service.salon_count} salon${service.salon_count > 1 ? 's' : ''} available</span>
                    <button class="find-btn">Find Salons →</button>
                </div>
            </div>
        `).join('');
    }

    function capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function updateAuthLink() {
        const authLink = document.getElementById('authLink');
        const user = getUser();

        if (user) {
            authLink.textContent = user.name.split(' ')[0];
            authLink.href = user.role === 'admin' ? '/admin.html' :
                user.role === 'salon_owner' ? '/owner.html' : '/salons.html';
        }
    }
});

// Global function to navigate to salons with service filter
function findSalons(serviceName) {
    window.location.href = `/salons.html?service=${serviceName}`;
}
