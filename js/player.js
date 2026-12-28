/**
 * Player Input Controller.
 * Supports keyboard (A/D, ArrowLeft/ArrowRight, Space, Escape, R),
 * canvas pointer drag-to-aim & click-to-activate, and tactile HUD buttons.
 */

export class PlayerInput {
  constructor(canvas, buttons, callbacks) {
    this.canvas = canvas;
    this.buttons = buttons;
    this.callbacks = callbacks;

    this.keys = {
      left: false,
      right: false,
    };
    this.pointerRotateDir = 0;
    this.isDraggingAperture = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    this._attach();
  }

  _attach() {
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
    }

    if (this.buttons) {
      this._bindHoldButton(this.buttons.ccw, -1);
      this._bindHoldButton(this.buttons.cw, 1);
      if (this.buttons.activate) {
        this.buttons.activate.addEventListener('click', () => {
          this.callbacks.onActivate?.();
        });
      }
    }
  }

  _bindHoldButton(btn, dir) {
    if (!btn) return;
    const startHold = (e) => {
      e.preventDefault();
      this.pointerRotateDir = dir;
      btn.classList.add('pressed');
    };
    const endHold = () => {
      if (this.pointerRotateDir === dir) {
        this.pointerRotateDir = 0;
      }
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointerleave', endHold);
    btn.addEventListener('pointercancel', endHold);
  }

  _handleBlur() {
    this.keys.left = false;
    this.keys.right = false;
    this.pointerRotateDir = 0;
    this.isDraggingAperture = false;
  }

  _handleKeyDown(e) {
    const code = e.code;
    const active = this.callbacks.isPlaying?.();

    if (
      active &&
      (code === 'Space' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown')
    ) {
      e.preventDefault();
    }

    if (code === 'Escape') {
      e.preventDefault();
      this.callbacks.onTogglePause?.();
      return;
    }

    if (code === 'KeyR' && !e.repeat) {
      this.callbacks.onQuickRestart?.();
      return;
    }

    if (code === 'Enter' && !e.repeat) {
      this.callbacks.onConfirm?.();
      return;
    }

    if (code === 'KeyA' || code === 'ArrowLeft') {
      this.keys.left = true;
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      this.keys.right = true;
    } else if (code === 'Space' && !e.repeat) {
      if (active) {
        this.callbacks.onActivate?.();
      }
    }
  }

  _handleKeyUp(e) {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') {
      this.keys.left = false;
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      this.keys.right = false;
    }
  }

  _canvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  _handlePointerDown(e) {
    if (!this.callbacks.isPlaying?.()) return;
    const pt = this._canvasPoint(e);
    this.isDraggingAperture = true;
    this.dragMoved = false;
    this.dragStart = pt;
  }

  _handlePointerMove(e) {
    if (!this.isDraggingAperture || !this.callbacks.isPlaying?.()) return;
    const pt = this._canvasPoint(e);
    const distMoved = Math.hypot(pt.x - this.dragStart.x, pt.y - this.dragStart.y);
    if (distMoved > 8) {
      this.dragMoved = true;
      const center = this.callbacks.getApertureCenter?.();
      if (center) {
        const ang = Math.atan2(pt.y - center.y, pt.x - center.x);
        this.callbacks.onAimAngle?.(ang);
      }
    }
  }

  _handlePointerUp(e) {
    if (!this.isDraggingAperture) return;
    const wasDrag = this.dragMoved;
    this.isDraggingAperture = false;
    this.dragMoved = false;

    if (!wasDrag && this.callbacks.isPlaying?.()) {
      const pt = this._canvasPoint(e);
      const center = this.callbacks.getApertureCenter?.();
      if (center) {
        const dist = Math.hypot(pt.x - center.x, pt.y - center.y);
        if (dist <= 185) {
          this.callbacks.onActivate?.();
        } else {
          // Clicking outside the ring aims the aperture toward that side
          const ang = Math.atan2(pt.y - center.y, pt.x - center.x);
          this.callbacks.onAimAngle?.(ang);
        }
      }
    }
  }

  getRotationDirection() {
    let dir = 0;
    if (this.keys.left) dir -= 1;
    if (this.keys.right) dir += 1;
    if (dir === 0 && this.pointerRotateDir !== 0) {
      dir = this.pointerRotateDir;
    }
    return dir;
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
  }
}
