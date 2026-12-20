import type { ContactInfo, Experience } from '@types';
import { formatExperience, getTotalExperience } from '@/utils';

interface ProfileDetailsProps {
  contactInfo: ContactInfo;
  experiences: Experience[];
  className: string;
}

export function ProfileDetails({ contactInfo, experiences, className }: ProfileDetailsProps) {
  const { years, months } = getTotalExperience(experiences);
  const linkStyle = 'break-all font-semibold underline underline-offset-4 hover:text-primary-600';
  return (
    <dl
      className={
        className +
        ' text-gray-800 dark:text-white [&_dt]:text-sm [&_dt]:text-gray-600 dark:[&_dt]:text-gray-400 [&_dd]:font-semibold'
      }
    >
      {experiences.length > 0 && (
        <div>
          <dt>Total Experience</dt>
          <dd className="text-xl text-primary-600 dark:text-primary-400">
            {formatExperience(years, months)}
          </dd>
        </div>
      )}
      {contactInfo.location && (
        <div>
          <dt>Location</dt>
          <dd>{contactInfo.location}</dd>
        </div>
      )}
      {contactInfo.email && (
        <div>
          <dt>Email</dt>
          <dd>
            <a className={linkStyle} href={'mailto:' + contactInfo.email}>
              {contactInfo.email}
            </a>
          </dd>
        </div>
      )}
      {contactInfo.phone && (
        <div>
          <dt>Phone</dt>
          <dd>
            <a className={linkStyle} href={'tel:' + contactInfo.phone.replace(/[\s()-]/g, '')}>
              {contactInfo.phone}
            </a>
          </dd>
        </div>
      )}
    </dl>
  );
}
