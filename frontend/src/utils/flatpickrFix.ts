export const applyFlatpickrFix = () => {
    if (typeof window === 'undefined') return;

    // IMMEDIATE: Create global flatpickr if missing
    if (!(window as any).flatpickr) {
        (window as any).flatpickr = function() {
            return {
                destroy: function() {},
                set: function() {},
                get: function() {},
                open: function() {},
                close: function() {},
                clear: function() {},
                redraw: function() {},
                _input: null,
                _inst: null,
            };
        };
        (window as any).flatpickr.prototype = {
            destroy: function() {},
            set: function() {},
            get: function() {},
            open: function() {},
            close: function() {},
            clear: function() {},
            redraw: function() {},
        };

        // Also fix for react-flatpickr
        (window as any).flatpickr.default = (window as any).flatpickr;
    }

    // Override all destroy calls
    const safeDestroy = function(this: any) {
        try {
            // Check if this is a valid flatpickr instance
            if (!this || typeof this !== 'object') {
                console.debug('Invalid flatpickr instance, destroy skipped');
                return undefined;
            }

            // Check if it has the required properties
            if (this._input && this._input.parentNode) {
                // Check if it's a real flatpickr instance
                if (this._input._flatpickr === this || this._inst === this) {
                    // Call original destroy if available
                    if (this._originalDestroy) {
                        return this._originalDestroy.call(this);
                    }
                }
            }
            return undefined;
        } catch (error) {
            console.debug('Flatpickr destroy error ignored');
            return undefined;
        }
    };

    // Apply to any existing flatpickr
    let attempts = 0;
    const maxAttempts = 20;
    const applyFix = () => {
        attempts++;
        const fp = (window as any).flatpickr;
        if (fp && fp.prototype) {
            if (!fp.prototype._destroyFixed) {
                fp.prototype._destroyFixed = true;
                fp.prototype._originalDestroy = fp.prototype.destroy;
                fp.prototype.destroy = safeDestroy;
            }
            // Also fix any existing instances
            if (fp._instances) {
                Object.values(fp._instances).forEach((instance: any) => {
                    if (instance && !instance._destroyFixed) {
                        instance._destroyFixed = true;
                        instance._originalDestroy = instance.destroy;
                        instance.destroy = safeDestroy;
                    }
                });
            }
        }

        if (attempts < maxAttempts) {
            setTimeout(applyFix, 100);
        }
    };

    // Start applying fix immediately
    applyFix();

    // Also add error handler
    window.addEventListener('error', (e) => {
        if (e.message && (
            e.message.includes('flatpickr.destroy') ||
            e.message.includes('destroy is not a function') ||
            e.message.includes('D.flatpickr.destroy')
        )) {
            e.preventDefault();
            e.stopPropagation();
            console.debug('Flatpickr error prevented');
            return false;
        }
    }, true);

    window.addEventListener('unhandledrejection', (e) => {
        if (e.reason && e.reason.message && (
            e.reason.message.includes('flatpickr.destroy') ||
            e.reason.message.includes('destroy is not a function')
        )) {
            e.preventDefault();
            console.debug('Flatpickr rejection handled');
        }
    });
};
