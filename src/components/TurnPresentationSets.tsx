import { Apple, ArrowRight, Bike, Cat, Crown, MessageCircle, PencilLine, Phone, Timer, Umbrella, UserRound, X } from "lucide-react";

export function TelephonePresentationSet() {
  return (
    <div className="telephone-set" aria-hidden="true">
      <div className="telephone-set__rings"><Phone /></div>
      <div className="telephone-set__bubble"><MessageCircle /></div>
      <div className="telephone-set__relay">
        <div className="telephone-set__card telephone-set__card--seed">
          <small>Palabra</small><strong>Gato</strong>
        </div>
        <span className="telephone-set__arrow"><ArrowRight /></span>
        <div className="telephone-set__card telephone-set__card--sketch">
          <small>Dibujo</small><Cat className="telephone-set__ink" />
          <PencilLine className="telephone-set__pencil" />
        </div>
        <span className="telephone-set__arrow"><ArrowRight /></span>
        <div className="telephone-set__card telephone-set__card--guess">
          <small>Interpretación</small><strong>¿Tigre?</strong>
        </div>
        <span className="telephone-set__arrow"><ArrowRight /></span>
        <div className="telephone-set__card telephone-set__card--result">
          <small>Nuevo dibujo</small>
          <span className="telephone-set__ink telephone-set__tiger"><Cat /><i /><i /><i /></span>
          <PencilLine className="telephone-set__pencil" />
        </div>
      </div>
    </div>
  );
}

export function LastStandingPresentationSet() {
  return (
    <div className="standing-set" aria-hidden="true">
      <div className="standing-set__photo-stack">
        <div className="standing-set__photo standing-set__photo--apple"><Apple /></div>
        <div className="standing-set__photo standing-set__photo--umbrella"><Umbrella /></div>
        <div className="standing-set__photo standing-set__photo--bike"><Bike /></div>
      </div>
      <div className="standing-set__relay">
        <div className="standing-set__team standing-set__team--first">
          <span className="standing-set__team-name">Equipo A</span>
          <span className="standing-set__time"><Timer /><b>1:23</b><i>1:30</i></span>
          <span className="standing-set__players"><UserRound /><UserRound /><Crown className="standing-set__winner" /></span>
        </div>
        <span className="standing-set__handoff"><ArrowRight /></span>
        <div className="standing-set__team standing-set__team--second">
          <span className="standing-set__team-name">Equipo B</span>
          <span className="standing-set__time"><Timer /><b>1:26</b><i>1:30</i></span>
          <span className="standing-set__players"><UserRound className="standing-set__out" /><X className="standing-set__mark" /><strong>−2 s</strong></span>
        </div>
        <span className="standing-set__handoff"><ArrowRight /></span>
        <div className="standing-set__team standing-set__team--third">
          <span className="standing-set__team-name">Equipo C</span>
          <span className="standing-set__time"><Timer /><b>0:00</b><i>1:30</i></span>
          <span className="standing-set__players"><UserRound className="standing-set__out" /><X className="standing-set__mark" /></span>
        </div>
      </div>
    </div>
  );
}
