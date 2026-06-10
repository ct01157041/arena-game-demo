import { _decorator, Component, Node, tween, Vec3, EventMouse, EventTouch } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('HoverScaleButton')
export class HoverScaleButton extends Component {
    @property
    normalScale: number = 1.0;

    @property
    hoverScale: number = 1.05;

    @property
    pressedScale: number = 0.95;

    @property
    duration: number = 0.08;

    private isHovering: boolean = false;

    onLoad() {
        this.node.on(Node.EventType.MOUSE_ENTER, this.onMouseEnter, this);
        this.node.on(Node.EventType.MOUSE_LEAVE, this.onMouseLeave, this);
        this.node.on(Node.EventType.MOUSE_DOWN, this.onMouseDown, this);
        this.node.on(Node.EventType.MOUSE_UP, this.onMouseUp, this);

        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);

        this.node.setScale(this.normalScale, this.normalScale, 1);
    }

    onDestroy() {
        this.node.off(Node.EventType.MOUSE_ENTER, this.onMouseEnter, this);
        this.node.off(Node.EventType.MOUSE_LEAVE, this.onMouseLeave, this);
        this.node.off(Node.EventType.MOUSE_DOWN, this.onMouseDown, this);
        this.node.off(Node.EventType.MOUSE_UP, this.onMouseUp, this);

        this.node.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.off(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    private onMouseEnter(_event: EventMouse) {
        this.isHovering = true;
        this.playScale(this.hoverScale);
    }

    private onMouseLeave(_event: EventMouse) {
        this.isHovering = false;
        this.playScale(this.normalScale);
    }

    private onMouseDown(_event: EventMouse) {
        this.playScale(this.pressedScale);
    }

    private onMouseUp(_event: EventMouse) {
        this.playScale(this.isHovering ? this.hoverScale : this.normalScale);
    }

    private onTouchStart(_event: EventTouch) {
        this.playScale(this.pressedScale);
    }

    private onTouchEnd(_event: EventTouch) {
        this.playScale(this.normalScale);
    }

    private onTouchCancel(_event: EventTouch) {
        this.playScale(this.normalScale);
    }

    private playScale(scaleValue: number) {
        tween(this.node).stop();

        tween(this.node)
            .to(this.duration, {
                scale: new Vec3(scaleValue, scaleValue, 1),
            })
            .start();
    }
}