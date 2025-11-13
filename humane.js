/**
 * humane.js
 * Humanized Messages for Notifications
 *
 * @VERSION 4.0.0
 * https://github.com/foo123/humane-js
 *
 * adapted from https://github.com/wavded/humane-js
 * @license MIT
 */
;!function (name, context, definition) {
    if (typeof module !== 'undefined') module.exports = definition(name, context);
    else if (typeof define === 'function' && typeof define.amd  === 'object') define(definition);
    else context[name] = definition(name, context);
}('humane', 'undefined' !== typeof self ? self : this, function (name, context) {
"use strict";

var win = window;
var doc = document;

var ENV = {
    on: function(el, type, cb) {
        'addEventListener' in win ? el.addEventListener(type, cb, false) : el.attachEvent('on'+type, cb);
    },
    off: function(el, type, cb) {
        'removeEventListener' in win ? el.removeEventListener(type, cb, false) : el.detachEvent('on'+type, cb);
    },
    bind: function(fn, ctx) {
        return function () {fn.apply(ctx, arguments);}
    },
    isArray: Array.isArray || function (obj) {return Object.prototype.toString.call(obj) === '[object Array]'},
    config: function (preferred, fallback) {
        return preferred != null ? preferred : fallback;
    },
    transSupport: false,
    useFilter: /msie [678]/i.test(navigator.userAgent), // sniff, sniff
    _checkTransition: function () {
        var el = doc.createElement('div');
        var vendors = {webkit: 'webkit', Moz: '', O: 'o', ms: 'MS'};

        for (var vendor in vendors)
        {
            if (vendor + 'Transition' in el.style)
            {
                this.vendorPrefix = vendors[vendor];
                this.transSupport = true;
            }
        }
    }
};
ENV._checkTransition()

function Humane(o)
{
    var self = this;
    o || (o = {});
    self.queue = [];
    self.baseCls = o.baseCls || 'humane';
    self.addnCls = o.addnCls || '';
    self.timeout = 'timeout' in o ? o.timeout : 2500;
    self.waitForMove = o.waitForMove || false;
    self.clickToClose = o.clickToClose || false;
    self.timeoutAfterMove = o.timeoutAfterMove || false;
    self.container = o.container;

    try {
        self._setupEl(); // attempt to setup elements
    } catch (e) {
        ENV.on(win, 'load', ENV.bind(self._setupEl, self)); // dom wasn't ready, wait till ready
    }
}
Humane.VERSION = '4.0.0';
Humane.prototype = {
    constructor: Humane,
    queue: null,
    baseCls: 'humane',
    addnCls: '',
    timeout: 2500,
    currentTimer: null,
    waitForMove: false,
    clickToClose: false,
    timeoutAfterMove: false,
    container: null,
    removeEventsSet: false,
    _animating: false,
    removeEvent: null,
    transEvent: null,
    currentMsg: null,
    _setupEl: function() {
        var self = this, el = doc.createElement('div')
        el.style.display = 'none'
        if (!self.container)
        {
            if (doc.body) self.container = doc.body;
            else throw 'document.body is null';
        }
        self.container.appendChild(el);
        self.el = el;
        self.removeEvent = ENV.bind(function() {
            var timeoutAfterMove = ENV.config(this.currentMsg.timeoutAfterMove, this.timeoutAfterMove);
            if (!timeoutAfterMove)
            {
                this.remove();
            }
            else
            {
                setTimeout(ENV.bind(this.remove, this), timeoutAfterMove);
            }
        }, self);

        self.transEvent = ENV.bind(self._afterAnimation, self);
        self._run();
    },
    _afterTimeout: function() {
        var self = this;
        if (!ENV.config(self.currentMsg.waitForMove, self.waitForMove))
        {
            self.remove();
        }
        else if (!self.removeEventsSet)
        {
            ENV.on(doc.body, 'mousemove', self.removeEvent);
            ENV.on(doc.body, 'click', self.removeEvent);
            ENV.on(doc.body, 'keypress', self.removeEvent);
            ENV.on(doc.body, 'touchstart', self.removeEvent);
            self.removeEventsSet = true;
        }
    },
    _run: function () {
        var self = this;
        if (self._animating || !self.queue.length || !self.el) return;

        self._animating = true;
        if (self.currentTimer)
        {
            clearTimeout(self.currentTimer);
            self.currentTimer = null;
        }

        var msg = self.queue.shift();
        var clickToClose = ENV.config(msg.clickToClose, self.clickToClose);

        if (clickToClose)
        {
            ENV.on(self.el, 'click', self.removeEvent);
            ENV.on(self.el, 'touchstart', self.removeEvent);
        }

        var timeout = ENV.config(msg.timeout, self.timeout);

        if (timeout > 0)
        {
            self.currentTimer = setTimeout(ENV.bind(self._afterTimeout, self), timeout);
        }

        if (ENV.isArray(msg.html))
        {
            msg.html = '<ul><li>'+msg.html.join('<li>')+'</ul>';
        }

        self.el.innerHTML = msg.html;
        self.currentMsg = msg;
        self.el.className = self.baseCls;
        if (ENV.transSupport)
        {
            self.el.style.display = 'block';
            setTimeout(ENV.bind(self._showMsg, self), 50);
        }
        else
        {
            self._showMsg();
        }

    },
    _setOpacity: function(opacity) {
        if (ENV.useFilter)
        {
            try {
                this.el.filters.item('DXImageTransform.Microsoft.Alpha').Opacity = opacity*100;
            } catch(err) {}
        }
        else
        {
            this.el.style.opacity = String(opacity);
        }
    },
    _showMsg: function() {
        var self = this, addnCls = ENV.config(self.currentMsg.addnCls, self.addnCls);
        if (ENV.transSupport)
        {
            self.el.className = self.baseCls+' '+addnCls+' '+self.baseCls+'-animate';
        }
        else
        {
            var opacity = 0;
            self.el.className = self.baseCls+' '+addnCls+' '+self.baseCls+'-js-animate';
            self._setOpacity(0); // reset value so hover states work
            self.el.style.display = 'block';

            var interval = setInterval(function() {
                if (opacity < 1)
                {
                    opacity += 0.1;
                    if (opacity > 1) opacity = 1;
                    self._setOpacity(opacity);
                }
                else
                {
                    clearInterval(interval);
                }
            }, 30);
        }
    },
    _hideMsg: function () {
        var self = this, addnCls = ENV.config(self.currentMsg.addnCls, self.addnCls);
        if (ENV.transSupport)
        {
            self.el.className = self.baseCls+' '+addnCls;
            ENV.on(self.el, ENV.vendorPrefix ? ENV.vendorPrefix+'TransitionEnd' : 'transitionend', self.transEvent);
        }
        else
        {
            var opacity = 1
            var interval = setInterval(function() {
                if(opacity > 0)
                {
                    opacity -= 0.1;
                    if (opacity < 0) opacity = 0;
                    self._setOpacity(opacity);
                }
                else
                {
                    self.el.className = self.baseCls+' '+addnCls;
                    clearInterval(interval);
                    self._afterAnimation();
                }
            }, 30);
        }
    },
    _afterAnimation: function() {
        var self = this;
        if (ENV.transSupport) ENV.off(self.el, ENV.vendorPrefix ? ENV.vendorPrefix+'TransitionEnd' : 'transitionend', self.transEvent);

        if (self.currentMsg.cb) self.currentMsg.cb()
        self.el.style.display = 'none';

        self._animating = false;
        self._run();
    },
    remove: function(e) {
        var self = this, cb = typeof e == 'function' ? e : null;

        ENV.off(doc.body, 'mousemove', self.removeEvent);
        ENV.off(doc.body, 'click', self.removeEvent);
        ENV.off(doc.body, 'keypress', self.removeEvent);
        ENV.off(doc.body, 'touchstart', self.removeEvent);
        ENV.off(this.el, 'click', self.removeEvent);
        ENV.off(this.el, 'touchstart', self.removeEvent);
        self.removeEventsSet = false;

        if (cb && self.currentMsg) self.currentMsg.cb = cb;
        if (self._animating) self._hideMsg();
        else if (cb) cb();
    },
    log: function(html, o, cb, defaults) {
        var self = this, msg = {};
        if (defaults)
        {
            for (var opt in defaults)
            {
                msg[opt] = defaults[opt];
            }
        }

        if (typeof o == 'function')
        {
            cb = o
        }
        else if (o)
        {
            for (var opt in o)
            {
                msg[opt] = o[opt];
            }
        }

        msg.html = html;
        if (cb) msg.cb = cb;
        self.queue.push(msg);
        self._run();
        return self;
    },
    spawn: function(defaults, newInstance) {
        var self = this;
        return function(html, o, cb) {
            (true === newInstance ? self.clone() : self).log(html, o, cb, defaults);
            return self;
        };
    },
    create: function(o) {
        return new Humane(o);
    },
    clone: function() {
        var self = this;
        return new Humane({
            baseCls: self.baseCls,
            addnCls: self.addnCls,
            timeout: self.timeout,
            waitForMove: self.waitForMove,
            clickToClose: self.clickToClose,
            timeoutAfterMove: self.timeoutAfterMove,
            container: self.container
        });
    }
};
return new Humane();
});
