"use client";

import endpoint from "@/api/endpoint";
import { Textinput } from "@/components/Form";
import Spinner from "@/components/spinner";
import useFetcher from "@/hooks/use-fetcher";
import useForm from "@/hooks/use-form";
import * as yup from "yup";

const schema = yup.object().shape({
  email: yup
    .string()
    .required("Email is required")
    .email("Invalid email address")
    .trim(),
});

const initial = { email: "" };

export default function AddBeneficiaries() {
  const { trigger, isMutating } = useFetcher(endpoint.beneficiaries);
  const { handleSubmit, handleChange, values, errors } = useForm({
    initial,
    schema,
    async onSubmit(p) {
      await trigger({ ...p, relationship: "friend", access_scope: "shared_only" })

    },
  });
  return (
    <form onSubmit={handleSubmit} className="space-y-[6px]">
      <label htmlFor="beneficiary-email" className="input-label !mb-[6px]">
        Email
      </label>
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start sm:gap-2">
        <div className="w-full flex-1">
          <Textinput
            name="email"
            type="email"
            id="beneficiary-email"
            placeholder="example@yahoo.com"
            className="!mt-0 text-text-neutral-strong placeholder:text-text-neutral-weaker"
            // Theme tokens like the about field; the shared input-base is white in every theme.
            inputClassName="!border-stroke-neutral-weak !bg-fill-neutral-weaker !shadow-none focus-within:!border-stroke-neutral-strong group-[.error]:!border-stroke-error-strong"
            onChange={handleChange}
            value={values.email}
            error={errors.email}
          />
        </div>
        <button
          type="submit"
          className="flex min-h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-stroke-neutral-weak px-8 text-center transition-[transform,background-color,border-color] duration-150 ease-out hover:border-stroke-neutral-strong hover:bg-bg-neutral-weaker active:scale-[0.98] sm:w-auto"
        >
          <span className="whitespace-nowrap text-center font-inter text-sm font-semibold text-text-neutral-strong">
            Send invite
          </span>
          <Spinner loading={isMutating} className="!size-4 !text-icon-neutral-strong" />
        </button>
      </div>
    </form>
  );
}
