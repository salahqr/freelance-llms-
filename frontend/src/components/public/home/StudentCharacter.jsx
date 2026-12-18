import { STUDENT_CHARACTER } from './coursePhotos';

export default function StudentCharacter() {
  return (
    <div className="hm-character">
      <span className="hm-character-glow" aria-hidden="true" />
      <span className="hm-character-shadow" aria-hidden="true" />
      <img className="hm-character-img" src={STUDENT_CHARACTER} alt="3D student working on a laptop" width="525" height="647" fetchPriority="high" />
    </div>
  );
}
