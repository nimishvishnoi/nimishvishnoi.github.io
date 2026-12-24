/**
 * Contact Section Component
 */
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { SectionTitle, Card, Button, SocialLinks } from '@components/ui';
import { LoadingOverlay } from '@components/ui/LoadingComponents';
import { useContent } from '@hooks/useContent';
import { useAppState } from '@hooks/useAppState';
import {
  validateContactForm,
  isFirebaseEnabled,
  submitContactForm,
  checkRateLimit,
  recordContactFormSubmission,
} from '@services/firebase';
import { loadRecaptchaScript, isRecaptchaEnabled, executeRecaptcha } from '@services/recaptcha';
import { createFormPersistence, debounce } from '@/utils/storage';
import analytics from '@services/analytics';
import { FaPhone, FaEnvelope, FaMapMarkerAlt } from 'react-icons/fa';

const getTimestamp = () => Date.now();

const CONTACT_LIMITS = {
  nameMax: 100,
  emailMax: 254,
  phoneMax: 30,
  subjectMax: 150,
  messageMin: 10,
  messageMax: 2000,
};

// Validation schema using Zod (honeypot must be empty)
const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(4, 'Please enter at least 4 characters')
    .max(CONTACT_LIMITS.nameMax, 'Please keep your name under 100 characters'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email')
    .max(CONTACT_LIMITS.emailMax, 'Please keep your email under 254 characters'),
  phone: z
    .string()
    .trim()
    .max(CONTACT_LIMITS.phoneMax, 'Please keep your phone under 30 characters')
    .regex(/^[+]?[\d\s\-()]{7,30}$/, 'Please enter a valid phone number (7-30 characters)')
    .optional()
    .or(z.literal('')),
  subject: z
    .string()
    .trim()
    .min(8, 'Please enter at least 8 characters')
    .max(CONTACT_LIMITS.subjectMax, 'Please keep the subject under 150 characters'),
  message: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.messageMin, 'Please write at least 10 characters')
    .max(CONTACT_LIMITS.messageMax, 'Please keep your message under 2000 characters'),
  website: z.string().max(200).optional().or(z.literal('')), // Honeypot field
});

type ContactFormInputs = z.infer<typeof contactFormSchema>;

export const ContactSection: React.FC = () => {
  const { content } = useContent();
  const { contactInfo } = content;
  const socialLinks = content.socialLinks.filter((link) =>
    ['GitHub', 'LinkedIn'].includes(link.platform)
  );
  const { state, dispatch } = useAppState();
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  );
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const { saveToStorage, getFromStorage, clearStorage } = useMemo(
    () => createFormPersistence('contact-form'),
    []
  );
  const submissionStartRef = useRef<number>(0);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInputs>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: (getFromStorage() as Partial<ContactFormInputs> | null) || undefined,
  });

  const formValues = useWatch({ control });
  const subjectLength = (formValues.subject ?? '').length;
  const messageLength = (formValues.message ?? '').length;
  const firebaseAvailable = isFirebaseEnabled;
  const recaptchaAvailable = isRecaptchaEnabled();
  const dialHref = `tel:${contactInfo.phone.replace(/[\s()-]/g, '')}`;

  const debouncedSave = useMemo(
    () =>
      debounce((data: Record<string, unknown>) => {
        saveToStorage(data);
      }, 1000),
    [saveToStorage]
  );

  // Auto-save form data excluding the honeypot field
  useEffect(() => {
    const { website: _honeypot, ...persistable } = formValues;
    debouncedSave(persistable);
  }, [formValues, debouncedSave]);

  // Load reCAPTCHA script on component mount
  useEffect(() => {
    if (recaptchaAvailable) {
      void loadRecaptchaScript().then((loaded) => {
        setRecaptchaLoaded(loaded);
      });
    }
  }, [recaptchaAvailable]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactInfo.email);
      setCopiedEmail(true);
      dispatch({ type: 'SET_SUCCESS_MESSAGE', payload: 'Email copied to clipboard.' });
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      dispatch({
        type: 'SET_ERROR',
        payload: {
          message: 'Could not copy email. Please copy it manually.',
          type: 'error',
          timestamp: Date.now(),
        },
      });
    }
  };

  const onSubmit = async (data: ContactFormInputs): Promise<void> => {
    submissionStartRef.current = getTimestamp();
    try {
      setSubmitStatus('loading');
      setErrorMessage('');
      dispatch({ type: 'SET_FORM_SUBMITTING', payload: true });

      // Honeypot check: if website field is filled, silently succeed
      if (data.website && data.website.trim().length > 0) {
        setSubmitStatus('success');
        reset();
        clearStorage();
        return;
      }

      // Rate limiting check: max 3 submissions per hour per device
      if (!checkRateLimit(3, 3600000)) {
        const errorMsg =
          'You have exceeded the maximum number of submissions. Please try again in 1 hour.';
        setErrorMessage(errorMsg);
        setSubmitStatus('error');
        return;
      }

      const validation = validateContactForm(data);
      if (!validation.isValid) {
        setErrorMessage('Please check all fields');
        setSubmitStatus('error');
        return;
      }

      let recaptchaToken = '';
      if (recaptchaAvailable && recaptchaLoaded) {
        recaptchaToken = await executeRecaptcha('contact_form_submit');
      }

      await submitContactForm(data, recaptchaToken);
      recordContactFormSubmission();

      const submissionDuration = getTimestamp() - submissionStartRef.current;

      try {
        await analytics.logFormSubmission('contact_form', true, submissionDuration);
      } catch (err) {
        if (import.meta.env.DEV) console.error('Analytics logging failed:', err);
      }

      setSubmitStatus('success');
      reset();
      clearStorage();
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Form submission error:', error);
      }
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to send message. Please try again.';
      setErrorMessage(errorMsg);
      setSubmitStatus('error');

      try {
        await analytics.logFormSubmission(
          'contact_form',
          false,
          getTimestamp() - submissionStartRef.current
        );
      } catch (err) {
        if (import.meta.env.DEV) console.error('Analytics logging failed:', err);
      }
    } finally {
      dispatch({ type: 'SET_FORM_SUBMITTING', payload: false });
    }
  };

  useEffect(() => {
    if (submitStatus !== 'success') {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setSubmitStatus('idle');
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [submitStatus]);

  return (
    <section
      id="contact"
      className="section-surface scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="container-custom">
        <SectionTitle
          eyebrow="05 / Contact"
          title="Let’s build something useful."
          subtitle="For engineering leadership, product development or a thoughtful conversation, reach out directly."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Contact Information */}
          <div className="space-y-6">
            <Card className="contact-info-card">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white">
                  <FaMapMarkerAlt size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="mb-1 font-[Raleway] text-lg font-bold">Location</h3>
                  <p className="text-gray-600 dark:text-gray-400">{contactInfo.location}</p>
                </div>
              </div>
            </Card>

            <Card className="contact-info-card">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary-600 text-white">
                  <FaEnvelope size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 font-[Raleway] text-lg font-bold">Email</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${contactInfo.email}`}
                      className="break-all text-primary-600 smooth-transition hover:text-primary-700 dark:text-primary-400"
                    >
                      {contactInfo.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      aria-label={copiedEmail ? 'Email copied' : 'Copy email address'}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:border-primary-400 hover:text-primary-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-500 dark:hover:text-primary-300"
                    >
                      {copiedEmail ? (
                        <>
                          <FiCheck aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <FiCopy aria-hidden="true" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="contact-info-card">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white">
                  <FaPhone size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="mb-1 font-[Raleway] text-lg font-bold">Phone</h3>
                  <a
                    href={dialHref}
                    className="text-primary-600 smooth-transition hover:text-primary-700 dark:text-primary-400"
                  >
                    {contactInfo.phone}
                  </a>
                </div>
              </div>
            </Card>

            <Card className="contact-form-card">
              <h3 className="mb-4 font-[Raleway] text-lg font-bold">Follow Me</h3>
              <SocialLinks links={socialLinks} size="lg" />
            </Card>
          </div>

          {/* Contact Form */}
          <Card>
            <h3 className="mb-6 font-[Raleway] text-xl font-bold">Send Me a Message</h3>

            {/* eslint-disable-next-line react-hooks/refs */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {!firebaseAvailable && (
                <div
                  role="status"
                  className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-600 dark:bg-amber-900/15 dark:text-amber-200"
                >
                  <p>
                    The online message form is temporarily unavailable. You can reach me directly at{' '}
                    <a href={`mailto:${contactInfo.email}`} className="font-semibold underline">
                      {contactInfo.email}
                    </a>
                    .
                  </p>
                  {import.meta.env.DEV && (
                    <p className="mt-2 text-xs opacity-80">
                      Dev note: add Firebase variables in{' '}
                      <code className="font-mono">.env.local</code> to enable submissions locally.
                    </p>
                  )}
                </div>
              )}

              {/* Name Field */}
              <div>
                <label htmlFor="name" className="mb-2 block font-accent text-sm font-semibold">
                  Your Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('name')}
                  id="name"
                  type="text"
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  placeholder="John Doe"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 smooth-transition focus:border-primary-600 focus:outline-none dark:border-gray-600 dark:bg-slate-800 dark:text-white"
                />
                {errors.name && (
                  <p id="name-error" className="mt-1 text-sm text-red-500">
                    {errors.name.message}
                  </p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="mb-2 block font-accent text-sm font-semibold">
                  Your Email <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  autoComplete="email"
                  maxLength={CONTACT_LIMITS.emailMax}
                  placeholder="john@example.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 smooth-transition focus:border-primary-600 focus:outline-none dark:border-gray-600 dark:bg-slate-800 dark:text-white"
                />
                {errors.email && (
                  <p id="email-error" className="mt-1 text-sm text-red-500">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Phone Field */}
              <div>
                <label htmlFor="phone" className="mb-2 block font-accent text-sm font-semibold">
                  Your Phone
                </label>
                <input
                  {...register('phone')}
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={CONTACT_LIMITS.phoneMax}
                  placeholder="+91 9876543210"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone-error' : undefined}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 smooth-transition focus:border-primary-600 focus:outline-none dark:border-gray-600 dark:bg-slate-800 dark:text-white"
                />
                {errors.phone && (
                  <p id="phone-error" className="mt-1 text-sm text-red-500">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              {/* Subject Field */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label htmlFor="subject" className="font-accent text-sm font-semibold">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {subjectLength}/{CONTACT_LIMITS.subjectMax}
                  </span>
                </div>
                <input
                  {...register('subject')}
                  id="subject"
                  type="text"
                  autoComplete="off"
                  maxLength={CONTACT_LIMITS.subjectMax}
                  placeholder="Project Discussion"
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? 'subject-error' : undefined}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 smooth-transition focus:border-primary-600 focus:outline-none dark:border-gray-600 dark:bg-slate-800 dark:text-white"
                />
                {errors.subject && (
                  <p id="subject-error" className="mt-1 text-sm text-red-500">
                    {errors.subject.message}
                  </p>
                )}
              </div>

              {/* Honeypot Field - Hidden from users */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  {...register('website')}
                  id="website"
                  type="text"
                  placeholder="Your Website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {/* Message Field */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label htmlFor="message" className="font-accent text-sm font-semibold">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {messageLength}/{CONTACT_LIMITS.messageMax}
                  </span>
                </div>
                <textarea
                  {...register('message')}
                  id="message"
                  rows={5}
                  minLength={CONTACT_LIMITS.messageMin}
                  maxLength={CONTACT_LIMITS.messageMax}
                  placeholder="Your message here..."
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'message-error' : undefined}
                  className="w-full resize-none rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-gray-900 smooth-transition focus:border-primary-600 focus:outline-none dark:border-gray-600 dark:bg-slate-800 dark:text-white"
                />
                {errors.message && (
                  <p id="message-error" className="mt-1 text-sm text-red-500">
                    {errors.message.message}
                  </p>
                )}
              </div>

              {/* Status Messages */}
              {submitStatus === 'success' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className="rounded-lg bg-green-100 p-4 font-accent text-sm text-green-700 dark:bg-green-900/30 dark:text-green-400"
                >
                  Success: Your message has been sent. Thank you for reaching out.
                </motion.div>
              )}

              {submitStatus === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="rounded-lg bg-red-100 p-4 font-accent text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                >
                  Error: {errorMessage || 'Failed to send message. Please try again.'}
                </motion.div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={
                  !firebaseAvailable ||
                  isSubmitting ||
                  submitStatus === 'loading' ||
                  state.isFormSubmitting
                }
                isLoading={isSubmitting || submitStatus === 'loading' || state.isFormSubmitting}
                className="w-full"
              >
                {submitStatus === 'loading' || state.isFormSubmitting
                  ? 'Sending...'
                  : 'Send Message'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Loading Overlay */}
      <LoadingOverlay isVisible={state.isFormSubmitting} message="Sending your message..." />
    </section>
  );
};
