import { mediaUrl } from '../api/client.js';
import { getInitials } from '../utils/format.js';

export default function Avatar({ name, photo }) {
  return photo ? <img className="avatar" src={mediaUrl(photo)} alt="" /> : <span className="avatar" aria-hidden="true">{getInitials(name)}</span>;
}
