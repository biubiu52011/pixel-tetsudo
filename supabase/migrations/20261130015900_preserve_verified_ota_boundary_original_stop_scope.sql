-- Preserve the original source stop selection; only the departure projection changes.
CREATE OR REPLACE VIEW public.train_timetable_stops WITH (security_invoker=true) AS
 SELECT m.timetable_id,
    m.stop_offset + s.stop_sequence - m.first_stop_sequence -
        CASE
            WHEN m.merge_first_stop THEN 1
            ELSE 0
        END AS stop_sequence,
    COALESCE(s.arrival_station_urn, s.departure_station_urn) AS station_urn,
    s.arrival_station_urn,
    s.departure_station_urn,
    s.arrival_clock,
        CASE
            WHEN t.line_key = 'KoizumiBranch'::text AND t.source_path = 'gtfs-stage:TokyoGTFS:bb1bf605817e7a3a65caffbcd019843aa0ffd5cb3b2c9fbb0444c8b3072ff87f:KoizumiBranch'::text AND s.stop_sequence = m.last_stop_sequence AND s.arrival_station_urn = 'odpt.Station:Tobu.KoizumiBranch.Ota'::text AND s.departure_station_urn = s.arrival_station_urn AND s.departure_clock = s.arrival_clock AND next_member.member_role = 'verified_continuation'::text AND boundary.departure_station_urn = 'odpt.Station:Tobu.Kiryu.Ota'::text AND boundary.departure_clock > s.arrival_clock AND NOT (EXISTS ( SELECT 1
               FROM manual_timetable_template_stops later
              WHERE later.template_id = m.source_template_id AND later.stop_sequence > s.stop_sequence)) AND (EXISTS ( SELECT 1
               FROM train_timetable_continuity c
              WHERE c.from_template_id = m.source_template_id AND c.to_template_id = next_member.source_template_id AND (c.junction_station_urn = ANY (ARRAY['odpt.Station:Tobu.KoizumiBranch.Ota'::text, 'odpt.Station:Tobu.Kiryu.Ota'::text])) AND c.arrival_clock = s.arrival_clock AND c.departure_clock = boundary.departure_clock AND c.connection_minutes >= 1 AND c.connection_minutes <= 29)) THEN boundary.departure_clock
            ELSE COALESCE(s.departure_clock,
            CASE
                WHEN s.stop_sequence = m.last_stop_sequence THEN boundary.departure_clock
                ELSE NULL::text
            END)
        END AS departure_clock,
    m.source_template_id,
    t.line_key,
    t.railway_urn,
    t.train_number,
    t.direction_urn,
    t.train_type_urn,
    t.source_revision_date
   FROM train_timetable_members m
     JOIN manual_timetable_template_stops s ON s.template_id = m.source_template_id
     JOIN manual_timetable_templates t ON t.id = m.source_template_id
     LEFT JOIN train_timetable_members next_member ON next_member.timetable_id = m.timetable_id AND next_member.segment_order = (m.segment_order + 1) AND next_member.merge_first_stop
     LEFT JOIN manual_timetable_template_stops boundary ON boundary.template_id = next_member.source_template_id AND boundary.stop_sequence = next_member.first_stop_sequence
  WHERE m.member_role <> 'duplicate_itinerary'::text AND NOT (m.merge_first_stop AND s.stop_sequence = m.first_stop_sequence);
