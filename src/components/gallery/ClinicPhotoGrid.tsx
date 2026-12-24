import Image from "next/image";
import type { GalleryPhoto } from "@/data/gallery";
import styles from "./ClinicPhotoGrid.module.css";

export default function ClinicPhotoGrid({ photos }: { photos: readonly GalleryPhoto[] }) {
  return (
    <ul className={styles.grid} data-clinic-photo-grid>
      {photos.map(photo => (
        <li key={photo.id} id={photo.id}>
          <figure>
            <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height}
              sizes="(max-width: 700px) 92vw, (max-width: 1100px) 48vw, 33vw"
              style={{ objectPosition: photo.position ?? "center" }} />
            <figcaption>{photo.title}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
