class WorkHoursTracker {
    constructor() {
        this.isTracking = false;
        this.isPaused = false;
        this.startTime = null;
        this.pausedTime = 0;
        this.currentSessionTime = 0;
        this.timer = null;
        this.workHours = this.loadData();
        this.jobTopics = this.loadJobTopics();
        this.currentTab = 'dashboard';
        this.timeFilter = 'all';
        
        this.initializeElements();
        this.bindEvents();
        this.initializeNavigation();
        this.updateDisplay();
        this.updateStats();
        this.displayEntries();
        this.updateDashboard();
        this.populateJobTopicsDropdowns();
        this.initializeDarkMode();
        this.initializeMobileFeatures();
        
        // Set today's date as default
        document.getElementById('entryDate').value = this.formatDateString(new Date());
        document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        this.entriesVisible = true;
    }
    
    // Helper function to format date consistently and avoid timezone issues
    formatDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    initializeElements() {
        this.elements = {
            // Navigation
            navItems: document.querySelectorAll('.nav-item'),
            pageTitle: document.getElementById('pageTitle'),
            
            // Timer controls
            startBtn: document.getElementById('startBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            stopBtn: document.getElementById('stopBtn'),
            currentTime: document.getElementById('currentTime'),
            taskDescription: document.getElementById('taskDescription'),
            sessionJobTopic: document.getElementById('sessionJobTopic'),
            
            // Dashboard elements
            dashStartBtn: document.getElementById('dashStartBtn'),
            dashStopBtn: document.getElementById('dashStopBtn'),
            dashCurrentTime: document.getElementById('dashCurrentTime'),
            dashTodayHours: document.getElementById('dashTodayHours'),
            dashWeekHours: document.getElementById('dashWeekHours'),
            dashMonthHours: document.getElementById('dashMonthHours'),
            dashRecentEntries: document.getElementById('dashRecentEntries'),
            
            // Forms and entries
            manualEntryForm: document.getElementById('manualEntryForm'),
            manualJobTopic: document.getElementById('manualJobTopic'),
            addNewTopicFromEntry: document.getElementById('addNewTopicFromEntry'),
            entriesContainer: document.getElementById('entriesContainer'),
            entriesContent: document.getElementById('entriesContent'),
            toggleEntriesBtn: document.getElementById('toggleEntriesBtn'),
            timeFilter: document.getElementById('timeFilter'),
            filteredCount: document.getElementById('filteredCount'),
            filteredTotal: document.getElementById('filteredTotal'),
            
            // Topic management
            addTopicForm: document.getElementById('addTopicForm'),
            topicName: document.getElementById('topicName'),
            topicCategory: document.getElementById('topicCategory'),
            topicColor: document.getElementById('topicColor'),
            topicDescription: document.getElementById('topicDescription'),
            topicsList: document.getElementById('topicsList'),
            
            // Export and settings
            exportBtn: document.getElementById('exportBtn'),
            clearBtn: document.getElementById('clearBtn'),
            importBtn: document.getElementById('importBtn'),
            importFile: document.getElementById('importFile'),
            darkMode: document.getElementById('darkMode'),
            shareAnalyticsBtn: document.getElementById('shareAnalyticsBtn'),
            
            // Stats
            todayHours: document.getElementById('todayHours'),
            weekHours: document.getElementById('weekHours'),
            monthHours: document.getElementById('monthHours'),
            totalEntries: document.getElementById('totalEntries'),
            weekDetail: document.getElementById('weekDetail'),
            monthDetail: document.getElementById('monthDetail'),
            weekDays: document.getElementById('weekDays'),
            
            // Weekly report elements
            weeklyReportCanvas: document.getElementById('weeklyReportCanvas'),
            weeklyReportModal: document.getElementById('weeklyReportModal'),
            reportImage: document.getElementById('reportImage')
        };
        
        this.entriesVisible = true;
    }

    bindEvents() {
        // Timer controls
        this.elements.startBtn.addEventListener('click', () => this.startTracking());
        this.elements.pauseBtn.addEventListener('click', () => this.pauseTracking());
        this.elements.stopBtn.addEventListener('click', () => this.stopTracking());
        
        // Dashboard quick controls
        this.elements.dashStartBtn.addEventListener('click', () => this.startTracking());
        this.elements.dashStopBtn.addEventListener('click', () => this.stopTracking());
        
        // Forms and data management
        this.elements.manualEntryForm.addEventListener('submit', (e) => this.addManualEntry(e));
        this.elements.addTopicForm.addEventListener('submit', (e) => this.addJobTopic(e));
        this.elements.addNewTopicFromEntry.addEventListener('click', () => this.showQuickTopicForm());
        this.elements.exportBtn.addEventListener('click', () => this.exportData());
        this.elements.clearBtn.addEventListener('click', () => this.clearAllData());
        this.elements.toggleEntriesBtn.addEventListener('click', () => this.toggleEntries());
        this.elements.timeFilter.addEventListener('change', () => this.filterEntries());
        this.elements.shareAnalyticsBtn.addEventListener('click', () => this.generateWeeklyReport());
        
        // Settings
        this.elements.importBtn.addEventListener('click', () => this.elements.importFile.click());
        this.elements.importFile.addEventListener('change', (e) => this.handleFileImport(e));
        this.elements.darkMode.addEventListener('change', () => this.toggleDarkMode());
    }

    initializeNavigation() {
        this.elements.navItems.forEach(item => {
            item.addEventListener('click', () => {
                const tabId = item.dataset.tab;
                this.switchTab(tabId);
            });
        });
    }

    switchTab(tabId) {
        // Update active navigation item
        this.elements.navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.tab === tabId) {
                item.classList.add('active');
            }
        });

        // Hide all tab content
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });

        // Show selected tab
        document.getElementById(tabId).classList.add('active');

        // Update page title
        const titles = {
            'dashboard': 'Dashboard',
            'current-session': 'Current Session',
            'add-entry': 'Add Manual Entry',
            'add-topic': 'Add Topic/Job',
            'analytics': 'Analytics',
            'entries': 'All Entries',
            'settings': 'Settings'
        };
        this.elements.pageTitle.textContent = titles[tabId] || 'Dashboard';
        this.currentTab = tabId;

        // Trigger specific updates based on tab
        if (tabId === 'dashboard') {
            this.updateDashboard();
        } else if (tabId === 'analytics') {
            this.updateStats();
        } else if (tabId === 'entries') {
            this.filterEntries();
        } else if (tabId === 'add-topic') {
            this.displayJobTopics();
        }
    }

    startTracking() {
        if (this.isPaused) {
            // Resume from pause
            this.startTime = Date.now() - this.pausedTime;
            this.isPaused = false;
        } else {
            // Start new session
            this.startTime = Date.now();
            this.pausedTime = 0;
            this.currentSessionTime = 0;
        }
        
        this.isTracking = true;
        
        // Update main session controls
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.stopBtn.disabled = false;
        
        // Update dashboard controls
        if (this.elements.dashStartBtn) {
            this.elements.dashStartBtn.disabled = true;
            this.elements.dashStopBtn.disabled = false;
        }
        
        this.timer = setInterval(() => this.updateTimer(), 1000);
    }

    pauseTracking() {
        if (this.isTracking && !this.isPaused) {
            this.pausedTime = Date.now() - this.startTime;
            this.isPaused = true;
            this.isTracking = false;
            
            clearInterval(this.timer);
            
            // Update main session controls
            this.elements.startBtn.disabled = false;
            this.elements.pauseBtn.disabled = true;
            this.elements.stopBtn.disabled = false;
            
            // Update dashboard controls - keep stop enabled, enable start
            if (this.elements.dashStartBtn) {
                this.elements.dashStartBtn.disabled = false;
                this.elements.dashStopBtn.disabled = false;
            }
        }
    }

    stopTracking() {
        if (this.isTracking || this.isPaused) {
            const endTime = Date.now();
            const totalTime = this.isPaused ? this.pausedTime : (endTime - this.startTime);
            
            // Save the work session
            this.saveWorkSession(totalTime);
            
            // Reset everything
            this.resetSession();
        }
    }

    resetSession() {
        this.isTracking = false;
        this.isPaused = false;
        this.startTime = null;
        this.pausedTime = 0;
        this.currentSessionTime = 0;
        
        clearInterval(this.timer);
        
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.stopBtn.disabled = true;
        this.elements.currentTime.textContent = '00:00:00';
        this.elements.taskDescription.value = '';
        this.elements.sessionJobTopic.value = '';
        
        // Update dashboard controls
        if (this.elements.dashStartBtn) {
            this.elements.dashStartBtn.disabled = false;
            this.elements.dashStopBtn.disabled = true;
            this.elements.dashCurrentTime.textContent = '00:00:00';
        }
    }

    updateTimer() {
        if (this.isTracking) {
            this.currentSessionTime = Date.now() - this.startTime;
            this.updateDisplay();
        }
    }

    updateDisplay() {
        const time = this.currentSessionTime;
        const hours = Math.floor(time / (1000 * 60 * 60));
        const minutes = Math.floor((time % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((time % (1000 * 60)) / 1000);
        
        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        this.elements.currentTime.textContent = timeString;
        
        // Update dashboard timer as well
        if (this.elements.dashCurrentTime) {
            this.elements.dashCurrentTime.textContent = timeString;
        }
    }

    saveWorkSession(duration) {
        const now = new Date();
        const jobTopicId = this.elements.sessionJobTopic.value;
        
        if (!jobTopicId) {
            alert('Please select a job/topic for this session!');
            return;
        }
        
        const entry = {
            id: Date.now(),
            date: this.formatDateString(now),  // Use consistent date formatting
            startTime: new Date(now.getTime() - duration).toTimeString().slice(0, 5),
            endTime: now.toTimeString().slice(0, 5),
            duration: duration,
            task: this.elements.taskDescription.value || 'Work session',
            jobTopicId: parseInt(jobTopicId)
        };
        
        this.workHours.push(entry);
        this.saveData();
        this.updateStats();
        this.displayEntries();
        this.updateDashboard();
        
        // Update current tab if needed
        if (this.currentTab === 'entries') {
            this.filterEntries();
        }
    }

    addManualEntry(e) {
        e.preventDefault();
        
        const date = document.getElementById('entryDate').value;
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;
        const task = document.getElementById('manualTaskDescription').value;
        const jobTopicId = document.getElementById('manualJobTopic').value;
        
        if (!jobTopicId) {
            alert('Please select a job/topic for this entry!');
            return;
        }
        
        // Calculate duration
        const start = new Date(`${date}T${startTime}`);
        const end = new Date(`${date}T${endTime}`);
        
        if (end <= start) {
            alert('End time must be after start time!');
            return;
        }
        
        const duration = end.getTime() - start.getTime();
        
        const entry = {
            id: Date.now(),
            date: date,
            startTime: startTime,
            endTime: endTime,
            duration: duration,
            task: task,
            jobTopicId: parseInt(jobTopicId)
        };
        
        this.workHours.push(entry);
        this.saveData();
        this.updateStats();
        this.displayEntries();
        this.updateDashboard();
        
        // Update current tab if needed
        if (this.currentTab === 'entries') {
            this.filterEntries();
        }
        
        // Reset form
        e.target.reset();
        document.getElementById('entryDate').value = this.formatDateString(new Date());
        
        // Show success message
        alert('Entry added successfully!');
    }

    deleteEntry(id) {
        if (confirm('Are you sure you want to delete this entry?')) {
            this.workHours = this.workHours.filter(entry => entry.id !== id);
            this.saveData();
            this.updateStats();
            this.updateDashboard();
            
            // Update the appropriate display based on current tab
            if (this.currentTab === 'entries') {
                this.filterEntries();
            } else {
                this.displayEntries();
            }
        }
    }

    editEntry(id) {
        const entry = this.workHours.find(e => e.id === id);
        if (!entry) return;

        // Create edit form HTML
        const editFormHtml = `
            <div class="edit-form-overlay" id="editFormOverlay">
                <div class="edit-form-container">
                    <h3><i class="fas fa-edit"></i> Edit Entry</h3>
                    <form id="editEntryForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editEntryDate">Date:</label>
                                <input type="date" id="editEntryDate" value="${entry.date}" required>
                            </div>
                            <div class="form-group">
                                <label for="editStartTime">Start Time:</label>
                                <input type="time" id="editStartTime" value="${entry.startTime}" required>
                            </div>
                            <div class="form-group">
                                <label for="editEndTime">End Time:</label>
                                <input type="time" id="editEndTime" value="${entry.endTime}" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="editTaskDescription">Task Description:</label>
                            <textarea id="editTaskDescription" rows="3" required>${entry.task}</textarea>
                        </div>
                        <div class="form-group">
                            <label for="editJobTopic">Job/Topic:</label>
                            <select id="editJobTopic" required>
                                <option value="">Select a job/topic</option>
                                <!-- Will be populated by JavaScript -->
                            </select>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Save Changes
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="tracker.cancelEdit()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        // Add form to page
        document.body.insertAdjacentHTML('beforeend', editFormHtml);

        // Populate job topics dropdown
        const editJobTopicDropdown = document.getElementById('editJobTopic');
        editJobTopicDropdown.innerHTML = '<option value="">Select a job/topic</option>';
        this.jobTopics.forEach(topic => {
            const option = document.createElement('option');
            option.value = topic.id;
            option.textContent = `${topic.name} (${topic.category})`;
            if (entry.jobTopicId && entry.jobTopicId == topic.id) {
                option.selected = true;
            }
            editJobTopicDropdown.appendChild(option);
        });

        // Bind form submit event
        document.getElementById('editEntryForm').addEventListener('submit', (e) => {
            this.saveEditedEntry(e, id);
        });

        // Close on overlay click
        document.getElementById('editFormOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'editFormOverlay') {
                this.cancelEdit();
            }
        });
    }

    saveEditedEntry(e, id) {
        e.preventDefault();
        
        const date = document.getElementById('editEntryDate').value;
        const startTime = document.getElementById('editStartTime').value;
        const endTime = document.getElementById('editEndTime').value;
        const task = document.getElementById('editTaskDescription').value;
        const jobTopicId = document.getElementById('editJobTopic').value;
        
        if (!jobTopicId) {
            alert('Please select a job/topic for this entry!');
            return;
        }
        
        // Calculate duration
        const start = new Date(`${date}T${startTime}`);
        const end = new Date(`${date}T${endTime}`);
        
        if (end <= start) {
            alert('End time must be after start time!');
            return;
        }
        
        const duration = end.getTime() - start.getTime();
        
        // Find and update the entry
        const entryIndex = this.workHours.findIndex(entry => entry.id === id);
        if (entryIndex !== -1) {
            this.workHours[entryIndex] = {
                ...this.workHours[entryIndex],
                date: date,
                startTime: startTime,
                endTime: endTime,
                duration: duration,
                task: task,
                jobTopicId: parseInt(jobTopicId)
            };
            
            this.saveData();
            this.updateStats();
            this.updateDashboard();
            
            // Update the appropriate display based on current tab
            if (this.currentTab === 'entries') {
                this.filterEntries();
            } else {
                this.displayEntries();
            }
            
            this.cancelEdit();
            alert('Entry updated successfully!');
        }
    }

    cancelEdit() {
        const overlay = document.getElementById('editFormOverlay');
        if (overlay) {
            overlay.remove();
        }
    }

    // Job Topics Management Methods
    loadJobTopics() {
        try {
            const saved = localStorage.getItem('chronoflowJobTopics');
            return saved ? JSON.parse(saved) : this.getDefaultTopics();
        } catch (error) {
            console.error('Error loading job topics:', error);
            return this.getDefaultTopics();
        }
    }

    getDefaultTopics() {
        return [
            {
                id: 1,
                name: 'General Work',
                category: 'Other',
                color: '#667eea',
                description: 'General work activities'
            }
        ];
    }

    saveJobTopics() {
        try {
            const dataStr = JSON.stringify(this.jobTopics, null, 2);
            localStorage.setItem('chronoflowJobTopics', dataStr);
        } catch (error) {
            console.error('Error saving job topics:', error);
            alert('Error saving job topics. Please try again.');
        }
    }

    addJobTopic(e) {
        e.preventDefault();
        
        const name = this.elements.topicName.value.trim();
        const category = this.elements.topicCategory.value;
        const color = this.elements.topicColor.value;
        const description = this.elements.topicDescription.value.trim();
        
        // Check if topic name already exists
        if (this.jobTopics.some(topic => topic.name.toLowerCase() === name.toLowerCase())) {
            alert('A topic with this name already exists!');
            return;
        }
        
        const newTopic = {
            id: Date.now(),
            name: name,
            category: category,
            color: color,
            description: description
        };
        
        this.jobTopics.push(newTopic);
        this.saveJobTopics();
        this.populateJobTopicsDropdowns();
        this.displayJobTopics();
        
        // Reset form
        e.target.reset();
        this.elements.topicColor.value = '#667eea';
        
        alert('Topic added successfully!');
    }

    deleteJobTopic(id) {
        // Check if topic is being used in any entries
        const isUsed = this.workHours.some(entry => entry.jobTopicId === id);
        
        if (isUsed) {
            if (!confirm('This topic is being used in some entries. Deleting it will remove the topic assignment from those entries. Continue?')) {
                return;
            }
            // Remove topic assignment from entries
            this.workHours = this.workHours.map(entry => {
                if (entry.jobTopicId === id) {
                    const { jobTopicId, ...entryWithoutTopic } = entry;
                    return entryWithoutTopic;
                }
                return entry;
            });
            this.saveData();
        }
        
        this.jobTopics = this.jobTopics.filter(topic => topic.id !== id);
        this.saveJobTopics();
        this.populateJobTopicsDropdowns();
        this.displayJobTopics();
        this.updateStats();
        this.updateDashboard();
        
        // Update current displays
        if (this.currentTab === 'entries') {
            this.filterEntries();
        } else {
            this.displayEntries();
        }
    }

    editJobTopic(id) {
        const topic = this.jobTopics.find(t => t.id === id);
        if (!topic) return;

        const editFormHtml = `
            <div class="edit-form-overlay" id="editTopicFormOverlay">
                <div class="edit-form-container">
                    <h3><i class="fas fa-edit"></i> Edit Topic</h3>
                    <form id="editTopicForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editTopicName">Topic Name:</label>
                                <input type="text" id="editTopicName" value="${topic.name}" required>
                            </div>
                            <div class="form-group">
                                <label for="editTopicCategory">Category:</label>
                                <select id="editTopicCategory" required>
                                    <option value="Development" ${topic.category === 'Development' ? 'selected' : ''}>Development</option>
                                    <option value="Design" ${topic.category === 'Design' ? 'selected' : ''}>Design</option>
                                    <option value="Marketing" ${topic.category === 'Marketing' ? 'selected' : ''}>Marketing</option>
                                    <option value="Administration" ${topic.category === 'Administration' ? 'selected' : ''}>Administration</option>
                                    <option value="Support" ${topic.category === 'Support' ? 'selected' : ''}>Support</option>
                                    <option value="Research" ${topic.category === 'Research' ? 'selected' : ''}>Research</option>
                                    <option value="Training" ${topic.category === 'Training' ? 'selected' : ''}>Training</option>
                                    <option value="Meeting" ${topic.category === 'Meeting' ? 'selected' : ''}>Meeting</option>
                                    <option value="Other" ${topic.category === 'Other' ? 'selected' : ''}>Other</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editTopicColor">Color:</label>
                                <input type="color" id="editTopicColor" value="${topic.color}" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="editTopicDescription">Description:</label>
                            <textarea id="editTopicDescription" rows="2">${topic.description || ''}</textarea>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Save Changes
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="tracker.cancelTopicEdit()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', editFormHtml);

        document.getElementById('editTopicForm').addEventListener('submit', (e) => {
            this.saveEditedTopic(e, id);
        });

        document.getElementById('editTopicFormOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'editTopicFormOverlay') {
                this.cancelTopicEdit();
            }
        });
    }

    saveEditedTopic(e, id) {
        e.preventDefault();
        
        const name = document.getElementById('editTopicName').value.trim();
        const category = document.getElementById('editTopicCategory').value;
        const color = document.getElementById('editTopicColor').value;
        const description = document.getElementById('editTopicDescription').value.trim();
        
        // Check if topic name already exists (excluding current topic)
        if (this.jobTopics.some(topic => topic.id !== id && topic.name.toLowerCase() === name.toLowerCase())) {
            alert('A topic with this name already exists!');
            return;
        }
        
        const topicIndex = this.jobTopics.findIndex(topic => topic.id === id);
        if (topicIndex !== -1) {
            this.jobTopics[topicIndex] = {
                ...this.jobTopics[topicIndex],
                name: name,
                category: category,
                color: color,
                description: description
            };
            
            this.saveJobTopics();
            this.populateJobTopicsDropdowns();
            this.displayJobTopics();
            this.cancelTopicEdit();
            alert('Topic updated successfully!');
        }
    }

    cancelTopicEdit() {
        const overlay = document.getElementById('editTopicFormOverlay');
        if (overlay) {
            overlay.remove();
        }
    }

    displayJobTopics() {
        const container = this.elements.topicsList;
        
        if (this.jobTopics.length === 0) {
            container.innerHTML = '<p class="no-data">No topics created yet. Add your first topic above!</p>';
            return;
        }
        
        container.innerHTML = this.jobTopics.map(topic => `
            <div class="topic-item">
                <div class="topic-info">
                    <div class="topic-header">
                        <span class="topic-color" style="background-color: ${topic.color}"></span>
                        <span class="topic-name">${topic.name}</span>
                        <span class="topic-category">${topic.category}</span>
                    </div>
                    ${topic.description ? `<div class="topic-description">${topic.description}</div>` : ''}
                </div>
                <div class="topic-actions">
                    <button class="btn btn-secondary btn-small" onclick="tracker.editJobTopic(${topic.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="tracker.deleteJobTopic(${topic.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    populateJobTopicsDropdowns() {
        const dropdowns = ['manualJobTopic', 'editJobTopic', 'sessionJobTopic'];
        
        dropdowns.forEach(dropdownId => {
            const dropdown = document.getElementById(dropdownId);
            if (!dropdown) return;
            
            const currentValue = dropdown.value;
            dropdown.innerHTML = '<option value="">Select a job/topic</option>';
            
            this.jobTopics.forEach(topic => {
                const option = document.createElement('option');
                option.value = topic.id;
                option.textContent = `${topic.name} (${topic.category})`;
                dropdown.appendChild(option);
            });
            
            // Restore previous selection if it still exists
            if (currentValue && this.jobTopics.some(topic => topic.id == currentValue)) {
                dropdown.value = currentValue;
            }
        });
    }

    showQuickTopicForm() {
        const quickFormHtml = `
            <div class="edit-form-overlay" id="quickTopicFormOverlay">
                <div class="edit-form-container">
                    <h3><i class="fas fa-briefcase"></i> Quick Add Topic</h3>
                    <form id="quickTopicForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="quickTopicName">Topic Name:</label>
                                <input type="text" id="quickTopicName" placeholder="e.g., Website Development" required>
                            </div>
                            <div class="form-group">
                                <label for="quickTopicCategory">Category:</label>
                                <select id="quickTopicCategory" required>
                                    <option value="">Select category</option>
                                    <option value="Development">Development</option>
                                    <option value="Design">Design</option>
                                    <option value="Marketing">Marketing</option>
                                    <option value="Administration">Administration</option>
                                    <option value="Support">Support</option>
                                    <option value="Research">Research</option>
                                    <option value="Training">Training</option>
                                    <option value="Meeting">Meeting</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-plus"></i> Add Topic
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="tracker.cancelQuickTopic()">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', quickFormHtml);

        document.getElementById('quickTopicForm').addEventListener('submit', (e) => {
            this.addQuickTopic(e);
        });

        document.getElementById('quickTopicFormOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'quickTopicFormOverlay') {
                this.cancelQuickTopic();
            }
        });
    }

    addQuickTopic(e) {
        e.preventDefault();
        
        const name = document.getElementById('quickTopicName').value.trim();
        const category = document.getElementById('quickTopicCategory').value;
        
        if (this.jobTopics.some(topic => topic.name.toLowerCase() === name.toLowerCase())) {
            alert('A topic with this name already exists!');
            return;
        }
        
        const newTopic = {
            id: Date.now(),
            name: name,
            category: category,
            color: '#667eea',
            description: ''
        };
        
        this.jobTopics.push(newTopic);
        this.saveJobTopics();
        this.populateJobTopicsDropdowns();
        
        // Select the new topic in the dropdown
        this.elements.manualJobTopic.value = newTopic.id;
        
        this.cancelQuickTopic();
        alert('Topic added successfully!');
    }

    cancelQuickTopic() {
        const overlay = document.getElementById('quickTopicFormOverlay');
        if (overlay) {
            overlay.remove();
        }
    }

    getTopicById(id) {
        return this.jobTopics.find(topic => topic.id == id);
    }

    updateStats() {
        const today = this.formatDateString(new Date());  // Use consistent date formatting
        const now = new Date();
        
        // Calculate week start (Monday = 1, Tuesday = 2, etc., Sunday = 0)
        // Adjust so Monday = 0, Tuesday = 1, etc., Sunday = 6
        const dayOfWeek = (now.getDay() + 6) % 7; // Convert Sunday=0 to Sunday=6, Monday=1 to Monday=0, etc.
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0);
        
        // Calculate month start
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        
        // Calculate today's hours
        const todayEntries = this.workHours.filter(entry => entry.date === today);
        const todayTotal = todayEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        // Calculate this week's hours
        const weekEntries = this.workHours.filter(entry => {
            const entryDate = new Date(entry.date + 'T00:00:00');
            return entryDate >= weekStart;
        });
        const weekTotal = weekEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        // Calculate this month's hours
        const monthEntries = this.workHours.filter(entry => {
            const entryDate = new Date(entry.date + 'T00:00:00');
            return entryDate >= monthStart;
        });
        const monthTotal = monthEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        // Update display
        this.elements.todayHours.textContent = this.formatDuration(todayTotal);
        this.elements.weekHours.textContent = this.formatDuration(weekTotal);
        this.elements.monthHours.textContent = this.formatDuration(monthTotal);
        this.elements.totalEntries.textContent = this.workHours.length;
        
        // Update detailed labels
        this.updateWeekDetail();
        this.updateMonthDetail();
        this.updateWeeklyBreakdown();
    }

    updateDashboard() {
        // Update dashboard stats
        const today = this.formatDateString(new Date());  // Use consistent date formatting
        const now = new Date();
        
        // Calculate week start (Monday to Sunday)
        const dayOfWeek = (now.getDay() + 6) % 7; // Convert Sunday=0 to Sunday=6, Monday=1 to Monday=0, etc.
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0);
        
        // Calculate month start
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        
        // Calculate totals
        const todayEntries = this.workHours.filter(entry => entry.date === today);
        const todayTotal = todayEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        const weekEntries = this.workHours.filter(entry => {
            const entryDate = new Date(entry.date + 'T00:00:00');
            return entryDate >= weekStart;
        });
        const weekTotal = weekEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        const monthEntries = this.workHours.filter(entry => {
            const entryDate = new Date(entry.date + 'T00:00:00');
            return entryDate >= monthStart;
        });
        const monthTotal = monthEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        this.elements.dashTodayHours.textContent = this.formatDuration(todayTotal);
        this.elements.dashWeekHours.textContent = this.formatDuration(weekTotal);
        this.elements.dashMonthHours.textContent = this.formatDuration(monthTotal);
        
        // Update recent entries
        this.updateDashboardRecentEntries();
        
        // Update dashboard timer
        if (this.elements.dashCurrentTime) {
            this.elements.dashCurrentTime.textContent = this.elements.currentTime.textContent;
        }
        
        // Update dashboard controls
        if (this.isTracking || this.isPaused) {
            this.elements.dashStartBtn.disabled = true;
            this.elements.dashStopBtn.disabled = false;
        } else {
            this.elements.dashStartBtn.disabled = false;
            this.elements.dashStopBtn.disabled = true;
        }
    }

    updateDashboardRecentEntries() {
        const recentEntries = [...this.workHours]
            .sort((a, b) => {
                const dateA = new Date(`${a.date}T${a.startTime}`);
                const dateB = new Date(`${b.date}T${b.startTime}`);
                return dateB - dateA;
            })
            .slice(0, 5);

        if (recentEntries.length === 0) {
            this.elements.dashRecentEntries.innerHTML = '<p class="no-data">No recent activity</p>';
            return;
        }

        this.elements.dashRecentEntries.innerHTML = recentEntries.map(entry => {
            const topic = this.getTopicById(entry.jobTopicId);
            return `
            <div class="entry-item">
                <div class="entry-info">
                    <div class="entry-date">${this.formatDate(entry.date)}</div>
                    <div class="entry-task">${entry.task}</div>
                    ${topic ? `<div class="entry-topic">
                        <span class="topic-tag small" style="background-color: ${topic.color}; color: white;">
                            ${topic.name}
                        </span>
                    </div>` : ''}
                </div>
                <div class="entry-duration">${this.formatDuration(entry.duration)}</div>
            </div>
        `;
        }).join('');
    }

    filterEntries() {
        const filter = this.elements.timeFilter.value;
        const today = new Date();
        const todayStr = this.formatDateString(today);  // Use consistent date formatting
        
        let filteredEntries = this.workHours;
        
        switch (filter) {
            case 'today':
                filteredEntries = this.workHours.filter(entry => entry.date === todayStr);
                break;
            case 'week':
                const dayOfWeek = (today.getDay() + 6) % 7; // Convert to Monday=0, Sunday=6
                const weekStart = new Date(today);
                weekStart.setDate(today.getDate() - dayOfWeek);
                filteredEntries = this.workHours.filter(entry => {
                    const entryDate = new Date(entry.date);
                    return entryDate >= weekStart;
                });
                break;
            case 'month':
                const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
                filteredEntries = this.workHours.filter(entry => {
                    const entryDate = new Date(entry.date);
                    return entryDate >= monthStart;
                });
                break;
            case 'year':
                const yearStart = new Date(today.getFullYear(), 0, 1);
                filteredEntries = this.workHours.filter(entry => {
                    const entryDate = new Date(entry.date);
                    return entryDate >= yearStart;
                });
                break;
            default:
                filteredEntries = this.workHours;
        }
        
        // Update filtered stats
        const filteredTotal = filteredEntries.reduce((sum, entry) => sum + entry.duration, 0);
        this.elements.filteredCount.textContent = filteredEntries.length;
        this.elements.filteredTotal.textContent = this.formatDuration(filteredTotal);
        
        // Display filtered entries
        this.displayFilteredEntries(filteredEntries);
    }

    displayFilteredEntries(entries) {
        const container = this.elements.entriesContainer;
        
        if (entries.length === 0) {
            container.innerHTML = '<p class="no-entries">No entries found for the selected period.</p>';
            return;
        }
        
        // Sort entries by date and start time (newest first)
        const sortedEntries = [...entries].sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.startTime}`);
            const dateB = new Date(`${b.date}T${b.startTime}`);
            return dateB - dateA;
        });
        
        container.innerHTML = sortedEntries.map(entry => {
            const topic = this.getTopicById(entry.jobTopicId);
            return `
            <div class="entry-item">
                <div class="entry-info">
                    <div class="entry-date">${this.formatDate(entry.date)}</div>
                    <div class="entry-time">${entry.startTime} - ${entry.endTime}</div>
                    <div class="entry-task">${entry.task}</div>
                    ${topic ? `<div class="entry-topic">
                        <span class="topic-tag" style="background-color: ${topic.color}; color: white;">
                            ${topic.name}
                        </span>
                    </div>` : ''}
                </div>
                <div class="entry-duration">${this.formatDuration(entry.duration)}</div>
                <div class="entry-actions">
                    <button class="btn btn-secondary btn-small" onclick="tracker.editEntry(${entry.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="tracker.deleteEntry(${entry.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        }).join('');
    }

    handleFileImport(event) {
        const file = event.target.files[0];
        if (file && file.type === 'application/json') {
            const reader = new FileReader();
            reader.onload = (e) => {
                if (confirm('Import this data? This will replace your current data.')) {
                    this.importData(e.target.result);
                }
            };
            reader.readAsText(file);
        }
        // Reset file input
        event.target.value = '';
    }

    updateWeekDetail() {
        const now = new Date();
        const dayOfWeek = (now.getDay() + 6) % 7; // Convert to Monday=0, Sunday=6
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - dayOfWeek);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        
        const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
        const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });
        const startDay = weekStart.getDate();
        const endDay = weekEnd.getDate();
        const year = weekStart.getFullYear();
        
        if (startMonth === endMonth) {
            this.elements.weekDetail.textContent = `Week of ${startMonth} ${startDay}-${endDay}, ${year}`;
        } else {
            this.elements.weekDetail.textContent = `Week of ${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
        }
    }

    updateMonthDetail() {
        const now = new Date();
        const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        this.elements.monthDetail.textContent = monthName;
    }

    updateWeeklyBreakdown() {
        const now = new Date();
        
        // Calculate week start (Monday to Sunday) - consistent with other functions
        const dayOfWeek = (now.getDay() + 6) % 7; // Convert Sunday=0 to Sunday=6, Monday=1 to Monday=0, etc.
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0);
        
        const today = this.formatDateString(new Date());  // Use consistent date formatting
        
        let weekHtml = '';
        
        for (let i = 0; i < 7; i++) {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + i);
            const dayString = this.formatDateString(day);  // Use consistent date formatting
            
            // Calculate hours for this day
            const dayEntries = this.workHours.filter(entry => entry.date === dayString);
            const dayTotal = dayEntries.reduce((sum, entry) => sum + entry.duration, 0);
            
            const dayName = day.toLocaleDateString('en-US', { weekday: 'short' });
            const dayDate = day.getDate();
            const isToday = dayString === today;
            
            weekHtml += `
                <div class="day-item ${isToday ? 'today' : ''}">
                    <span class="day-name">${dayName}</span>
                    <span class="day-date">${dayDate}</span>
                    <span class="day-hours">${this.formatDurationShort(dayTotal)}</span>
                </div>
            `;
        }
        
        this.elements.weekDays.innerHTML = weekHtml;
    }

    formatDurationShort(milliseconds) {
        const hours = Math.floor(milliseconds / (1000 * 60 * 60));
        const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hours === 0 && minutes === 0) return '0h';
        if (hours === 0) return `${minutes}m`;
        if (minutes === 0) return `${hours}h`;
        return `${hours}h${minutes}m`;
    }

    formatDuration(milliseconds) {
        const hours = Math.floor(milliseconds / (1000 * 60 * 60));
        const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${minutes}m`;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    saveData() {
        try {
            const dataStr = JSON.stringify(this.workHours, null, 2);
            localStorage.setItem('chronoflowData', dataStr);
            
            // Also create a downloadable JSON file for backup
            this.createBackupFile(dataStr);
        } catch (error) {
            console.error('Error saving data:', error);
            alert('Error saving data. Please try again.');
        }
    }

    loadData() {
        try {
            const saved = localStorage.getItem('chronoflowData');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Error loading data:', error);
            return [];
        }
    }

    createBackupFile(dataStr) {
        try {
            // Create a blob with the JSON data
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            // Store the URL for later download
            this.backupUrl = url;
        } catch (error) {
            console.error('Error creating backup file:', error);
        }
    }

    exportData() {
        try {
            const dataStr = JSON.stringify(this.workHours, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `chronoflow-export-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error exporting data:', error);
            alert('Error exporting data. Please try again.');
        }
    }

    clearAllData() {
        if (confirm('Are you sure you want to clear all data? This action cannot be undone!')) {
            this.workHours = [];
            localStorage.removeItem('chronoflowData');
            this.updateStats();
            this.updateDashboard();
            this.resetSession();
            
            // Update the appropriate display based on current tab
            if (this.currentTab === 'entries') {
                this.filterEntries();
            } else {
                this.displayEntries();
            }
            
            alert('All data has been cleared successfully.');
        }
    }

    // Import data functionality
    importData(jsonData) {
        try {
            const importedData = JSON.parse(jsonData);
            if (Array.isArray(importedData)) {
                this.workHours = importedData;
                this.saveData();
                this.updateStats();
                this.updateDashboard();
                
                // Update the appropriate display based on current tab
                if (this.currentTab === 'entries') {
                    this.filterEntries();
                } else {
                    this.displayEntries();
                }
                
                alert('Data imported successfully!');
            } else {
                throw new Error('Invalid data format');
            }
        } catch (error) {
            console.error('Error importing data:', error);
            alert('Error importing data. Please check the file format.');
        }
    }

    toggleEntries() {
        this.entriesVisible = !this.entriesVisible;
        const content = this.elements.entriesContent;
        const button = this.elements.toggleEntriesBtn;
        
        if (this.entriesVisible) {
            content.classList.remove('collapsed');
            button.innerHTML = '<i class="fas fa-chevron-up"></i> Hide';
        } else {
            content.classList.add('collapsed');
            button.innerHTML = '<i class="fas fa-chevron-down"></i> Show';
        }
    }

    displayEntries() {
        // This method delegates to displayFilteredEntries for consistency
        // Only update entries if we're on the All Entries tab
        if (this.currentTab === 'entries') {
            this.filterEntries();
        } else {
            // For other tabs, just update the basic container (if it exists)
            const container = this.elements.entriesContainer;
            if (container && this.currentTab !== 'dashboard') {
                if (this.workHours.length === 0) {
                    container.innerHTML = '<p class="no-entries">No entries yet. Start tracking your time!</p>';
                    return;
                }
                
                // Sort entries by date and start time (newest first)
                const sortedEntries = [...this.workHours].sort((a, b) => {
                    const dateA = new Date(`${a.date}T${a.startTime}`);
                    const dateB = new Date(`${b.date}T${b.startTime}`);
                    return dateB - dateA;
                });
                
                container.innerHTML = sortedEntries.map(entry => {
                    const topic = this.getTopicById(entry.jobTopicId);
                    return `
                    <div class="entry-item">
                        <div class="entry-info">
                            <div class="entry-date">${this.formatDate(entry.date)}</div>
                            <div class="entry-time">${entry.startTime} - ${entry.endTime}</div>
                            <div class="entry-task">${entry.task}</div>
                            ${topic ? `<div class="entry-topic">
                                <span class="topic-tag" style="background-color: ${topic.color}; color: white;">
                                    ${topic.name}
                                </span>
                            </div>` : ''}
                        </div>
                        <div class="entry-duration">${this.formatDuration(entry.duration)}</div>
                        <div class="entry-actions">
                            <button class="btn btn-secondary btn-small" onclick="tracker.editEntry(${entry.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger btn-small" onclick="tracker.deleteEntry(${entry.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
                }).join('');
            }
        }
    }

    // Dark Mode Methods
    initializeDarkMode() {
        // Load dark mode preference from localStorage
        const darkModeEnabled = localStorage.getItem('darkMode') === 'true';
        this.elements.darkMode.checked = darkModeEnabled;
        if (darkModeEnabled) {
            document.body.classList.add('dark-mode');
        }
    }

    toggleDarkMode() {
        const isDarkMode = this.elements.darkMode.checked;
        
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
            localStorage.setItem('darkMode', 'true');
        } else {
            document.body.classList.remove('dark-mode');
            localStorage.setItem('darkMode', 'false');
        }
    }

    // Weekly Report Generation Methods
    generateWeeklyReport() {
        const canvas = this.elements.weeklyReportCanvas;
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Set canvas size for high resolution
        canvas.width = 1200;
        canvas.height = 800;
        
        // Create gradient background
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Add company header area
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(0, 0, canvas.width, 120);
        
        // Title
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Weekly Work Report', canvas.width / 2, 70);
        
        // Get current week data
        const now = new Date();
        
        // Calculate week start (Monday = 1, Tuesday = 2, etc., Sunday = 0)
        // Adjust so Monday = 0, Tuesday = 1, etc., Sunday = 6
        const dayOfWeek = (now.getDay() + 6) % 7; // Convert Sunday=0 to Sunday=6, Monday=1 to Monday=0, etc.
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - dayOfWeek);
        weekStart.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        
        // Week range
        ctx.font = '24px "Segoe UI", Arial, sans-serif';
        const weekRange = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        ctx.fillText(weekRange, canvas.width / 2, 105);
        
        // Calculate week totals
        const weekEntries = this.workHours.filter(entry => {
            const entryDate = new Date(entry.date + 'T00:00:00');
            return entryDate >= weekStart && entryDate <= weekEnd;
        });
        const totalWeekHours = weekEntries.reduce((sum, entry) => sum + entry.duration, 0);
        
        // Main stats section
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(50, 160, canvas.width - 100, 200);
        
        // Total hours for the week
        ctx.fillStyle = '#2d3748';
        ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Total Hours This Week', canvas.width / 2, 210);
        
        ctx.font = 'bold 72px "Courier New", monospace';
        ctx.fillStyle = '#667eea';
        ctx.fillText(this.formatDuration(totalWeekHours), canvas.width / 2, 290);
        
        ctx.font = '20px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#4a5568';
        ctx.fillText(`${weekEntries.length} work sessions recorded`, canvas.width / 2, 330);
        
        // Daily breakdown
        this.drawDailyBreakdown(ctx, weekStart, 160, 400);
        
        // Topics breakdown if available
        if (this.jobTopics.length > 0) {
            this.drawTopicsBreakdown(ctx, weekEntries, 160, 580);
        }
        
        // Footer
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '16px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Generated on ${new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        })}`, 60, canvas.height - 30);
        
        ctx.textAlign = 'right';
        ctx.fillText('ChronoFlow', canvas.width - 60, canvas.height - 30);
        
        // Convert to image and show modal
        const imageDataUrl = canvas.toDataURL('image/png', 1.0);
        this.elements.reportImage.src = imageDataUrl;
        this.elements.weeklyReportModal.style.display = 'flex';
    }
    
    drawDailyBreakdown(ctx, weekStart, startX, startY) {
        const dayWidth = 140;
        const dayHeight = 120;
        const daySpacing = 20;
        const totalWidth = (dayWidth * 7) + (daySpacing * 6);
        const offsetX = (ctx.canvas.width - totalWidth) / 2;
        
        // Background for daily breakdown
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(50, startY - 40, ctx.canvas.width - 100, dayHeight + 80);
        
        // Title
        ctx.fillStyle = '#2d3748';
        ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Daily Breakdown', ctx.canvas.width / 2, startY - 10);
        
        for (let i = 0; i < 7; i++) {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + i);
            const dayString = this.formatDateString(day);  // Use consistent date formatting
            
            // Get the actual day name from the date object to ensure alignment
            const dayName = day.toLocaleDateString('en-US', { weekday: 'short' });
            
            const dayEntries = this.workHours.filter(entry => entry.date === dayString);
            const dayTotal = dayEntries.reduce((sum, entry) => sum + entry.duration, 0);
            
            const x = offsetX + (i * (dayWidth + daySpacing));
            const y = startY + 20;
            
            // Day card background
            const isToday = dayString === new Date().toISOString().split('T')[0];
            if (isToday) {
                ctx.fillStyle = '#667eea';
            } else {
                ctx.fillStyle = '#f8fafc';
            }
            ctx.fillRect(x, y, dayWidth, dayHeight);
            
            // Day card border
            ctx.strokeStyle = isToday ? '#667eea' : '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, dayWidth, dayHeight);
            
            // Day name
            ctx.fillStyle = isToday ? 'white' : '#4a5568';
            ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(dayName, x + dayWidth / 2, y + 25);
            
            // Date
            ctx.font = '14px "Segoe UI", Arial, sans-serif';
            ctx.fillText(day.getDate().toString(), x + dayWidth / 2, y + 45);
            
            // Hours
            ctx.font = 'bold 20px "Courier New", monospace';
            ctx.fillStyle = isToday ? 'white' : '#667eea';
            ctx.fillText(this.formatDurationShort(dayTotal), x + dayWidth / 2, y + 80);
            
            // Session count
            ctx.font = '12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = isToday ? 'rgba(255,255,255,0.8)' : '#718096';
            ctx.fillText(`${dayEntries.length} session${dayEntries.length !== 1 ? 's' : ''}`, x + dayWidth / 2, y + 100);
        }
    }
    
    drawTopicsBreakdown(ctx, weekEntries, startX, startY) {
        // Group entries by topic
        const topicGroups = {};
        weekEntries.forEach(entry => {
            if (entry.jobTopicId) {
                const topic = this.getTopicById(entry.jobTopicId);
                if (topic) {
                    if (!topicGroups[topic.id]) {
                        topicGroups[topic.id] = {
                            topic: topic,
                            hours: 0,
                            count: 0
                        };
                    }
                    topicGroups[topic.id].hours += entry.duration;
                    topicGroups[topic.id].count += 1;
                }
            }
        });
        
        const topicsList = Object.values(topicGroups).sort((a, b) => b.hours - a.hours);
        
        if (topicsList.length === 0) return;
        
        // Background for topics breakdown
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillRect(50, startY - 40, ctx.canvas.width - 100, 140);
        
        // Title
        ctx.fillStyle = '#2d3748';
        ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Time by Topic', ctx.canvas.width / 2, startY - 10);
        
        const maxTopics = Math.min(topicsList.length, 5);
        const topicWidth = 200;
        const topicSpacing = 20;
        const totalWidth = (topicWidth * maxTopics) + (topicSpacing * (maxTopics - 1));
        const offsetX = (ctx.canvas.width - totalWidth) / 2;
        
        for (let i = 0; i < maxTopics; i++) {
            const topicData = topicsList[i];
            const x = offsetX + (i * (topicWidth + topicSpacing));
            const y = startY + 20;
            
            // Topic card background
            ctx.fillStyle = topicData.topic.color || '#667eea';
            ctx.fillRect(x, y, topicWidth, 80);
            
            // Topic name
            ctx.fillStyle = 'white';
            ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(topicData.topic.name, x + topicWidth / 2, y + 25);
            
            // Hours
            ctx.font = 'bold 18px "Courier New", monospace';
            ctx.fillText(this.formatDurationShort(topicData.hours), x + topicWidth / 2, y + 50);
            
            // Session count
            ctx.font = '12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fillText(`${topicData.count} session${topicData.count !== 1 ? 's' : ''}`, x + topicWidth / 2, y + 70);
        }
    }
    
    downloadWeeklyReport() {
        const canvas = this.elements.weeklyReportCanvas;
        const link = document.createElement('a');
        
        // Get current week for filename
        const now = new Date();
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
        
        const filename = `weekly-report-${weekStart.toISOString().split('T')[0]}.png`;
        
        link.download = filename;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();
        
        // Close modal
        this.closeReportModal();
    }
    
    closeReportModal() {
        this.elements.weeklyReportModal.style.display = 'none';
    }
    
    // Mobile-specific features and optimizations
    initializeMobileFeatures() {
        // Detect if user is on a mobile device
        this.isMobile = window.innerWidth <= 768;
        
        // Handle orientation changes
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                this.handleOrientationChange();
            }, 100);
        });
        
        // Handle window resize for responsive breakpoints
        window.addEventListener('resize', () => {
            const wasMobile = this.isMobile;
            this.isMobile = window.innerWidth <= 768;
            
            if (wasMobile !== this.isMobile) {
                this.handleResponsiveChange();
            }
        });
        
        // Improve touch scrolling for mobile
        if (this.isMobile) {
            this.optimizeForMobile();
        }
        
        // Add mobile-specific event listeners
        this.addMobileEventListeners();
    }
    
    handleOrientationChange() {
        // Recalculate layouts after orientation change
        this.updateDisplay();
        this.updateDashboard();
        
        // Ensure proper focus management
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
    }
    
    handleResponsiveChange() {
        // Update display when switching between mobile/desktop
        this.updateDisplay();
        this.updateStats();
        this.updateDashboard();
        
        // Optimize navigation for current screen size
        if (this.isMobile) {
            this.optimizeForMobile();
        }
    }
    
    optimizeForMobile() {
        // Ensure sidebar navigation is optimized for mobile
        const sidebarNav = document.querySelector('.sidebar-nav ul');
        if (sidebarNav) {
            // Enable smooth scrolling
            sidebarNav.style.scrollBehavior = 'smooth';
        }
        
        // Optimize entry containers for touch scrolling
        const entriesContainer = document.getElementById('entriesContainer');
        if (entriesContainer) {
            entriesContainer.style.webkitOverflowScrolling = 'touch';
        }
        
        // Optimize recent entries for mobile
        const recentList = document.querySelector('.recent-list');
        if (recentList) {
            recentList.style.webkitOverflowScrolling = 'touch';
        }
    }
    
    addMobileEventListeners() {
        // Prevent zoom on double-tap for specific elements
        const preventZoomElements = document.querySelectorAll('.btn, .nav-item');
        preventZoomElements.forEach(element => {
            element.addEventListener('touchend', (e) => {
                e.preventDefault();
                element.click();
            });
        });
        
        // Handle mobile keyboard visibility
        if (this.isMobile) {
            const inputs = document.querySelectorAll('input, textarea, select');
            inputs.forEach(input => {
                input.addEventListener('focus', () => {
                    setTimeout(() => {
                        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 300);
                });
            });
        }
        
        // Add swipe gesture for navigation (basic implementation)
        let touchStartX = null;
        let touchStartY = null;
        
        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });
        
        document.addEventListener('touchend', (e) => {
            if (!touchStartX || !touchStartY) return;
            
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;
            
            // Only trigger swipe if horizontal movement is significant and vertical is minimal
            if (Math.abs(deltaX) > 100 && Math.abs(deltaY) < 50) {
                // You could implement tab switching here if desired
                // For now, we'll keep it simple
            }
            
            touchStartX = null;
            touchStartY = null;
        });
    }
}

// Initialize the tracker when the page loads
let tracker;
document.addEventListener('DOMContentLoaded', () => {
    tracker = new WorkHoursTracker();
    
    // Add drag and drop functionality for importing JSON files
    document.body.addEventListener('dragover', (e) => {
        e.preventDefault();
    });
    
    document.body.addEventListener('drop', (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type === 'application/json') {
            const reader = new FileReader();
            reader.onload = (event) => {
                if (confirm('Import this data? This will replace your current data.')) {
                    tracker.importData(event.target.result);
                }
            };
            reader.readAsText(files[0]);
        }
    });
});

// Prevent data loss on page unload if tracking
window.addEventListener('beforeunload', (e) => {
    if (tracker && (tracker.isTracking || tracker.isPaused)) {
        e.preventDefault();
        e.returnValue = 'You have an active time tracking session. Are you sure you want to leave?';
    }
});
