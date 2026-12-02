begin;

-- Preserve records for operational retention handling. No end-user role can
-- read or write the retired student tables, including via the old RPCs.
revoke all on public.education_classes, public.education_students, public.education_lessons,
  public.education_writings, private.education_invites from public, anon, authenticated, pil_worker;
revoke insert(tenant_id,name,reading_level) on public.education_classes from authenticated;
revoke insert(id,class_id,title,content), update(title,content,published_at) on public.education_lessons from authenticated;
revoke insert(lesson_id,class_id,student_id,body), update(body,submitted_at) on public.education_writings from authenticated;

revoke execute on function
  public.join_education_class(text,text), private.join_education_class(text,text),
  public.rotate_education_invite(uuid), private.rotate_education_invite(uuid),
  public.save_education_draft(uuid,uuid,text),
  public.review_education_writing(uuid,uuid,text), private.review_education_writing(uuid,uuid,text),
  private.education_access(uuid,boolean)
  from public, anon, authenticated, pil_worker;

commit;
