import{T as f}from"./TablePagination-BwOdV8x0.js";import"./iframe-XwtndbO8.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BEP1v8vl.js";import"./index-DU8jizSs.js";import"./Select-DbUjl5Tl.js";import"./BUIRoutingProvider-BCNRoSAj.js";import"./openLink-BRPB1VdZ.js";import"./Button-DaLl8OOj.js";import"./utils-BhIf5lxl.js";import"./Label-B9lWQlbY.js";import"./Hidden-Bc8osCFO.js";import"./filterDOMProps-CpuExmp7.js";import"./useLabel-rfs9Oqx0.js";import"./useLabels-B9dVp-_0.js";import"./number-CChR3gIQ.js";import"./I18nProvider-DJq88i7z.js";import"./useButton-Cxkueug1.js";import"./usePress-DQK1N1pn.js";import"./textSelection-DTK5H4H6.js";import"./getMetaValue-BnQKwjI_.js";import"./useFocusRing-CraH8IUt.js";import"./useHover-DIsnItk4.js";import"./FieldError-DnsedeH4.js";import"./Text-Bbc03GtI.js";import"./Form-CpvJXGwi.js";import"./useFormValidation-Bt4raY-V.js";import"./ListBox-DFY2ITzo.js";import"./useCollection-BndnMtCq.js";import"./CollectionBuilder-CVyZXGDc.js";import"./keyboard-DDlMMhDZ.js";import"./FocusScope-CogPBF-K.js";import"./useEvent-Cdt5XZO4.js";import"./useControlledState-1v6WQkue.js";import"./useLoadMoreSentinel-Cyrdbde-.js";import"./Autocomplete-yznldr4O.js";import"./useLocalizedStringFormatter-gh-FmkTq.js";import"./SelectionIndicator-t-VV9ODE.js";import"./Separator-DW7Sd7_c.js";import"./useListState-CnOmO8YL.js";import"./Dialog-1MhFweDU.js";import"./Heading-DZMC-Ypf.js";import"./useOverlayTriggerState-DWa3m2IM.js";import"./VisuallyHidden-D5l3jS6J.js";import"./animation-vgNRjuAj.js";import"./useField-CZ5rorar.js";import"./useFormReset-B6VBHbji.js";import"./Input-CJgYFk7e.js";import"./SearchField-D5VM5UFa.js";import"./useTextField-Dfsljon-.js";import"./useFilter-flvHCiR1.js";import"./useCollectionAdapter-X_6todns.js";import"./Avatar-Cl7cTnLG.js";import"./Skeleton-DOSd6_tK.js";import"./FieldLabel-uhs_AdI6.js";import"./FieldError-DrPbSyNq.js";import"./Popover-BpB7Ow4L.js";import"./Text-DV8YMRKW.js";import"./ButtonIcon-i0jClRKA.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onFirstPage: noop,
    onNextPage: noop,
    onPreviousPage: noop,
    onLastPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showFirstLastButtons: true
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined,
    onFirstPage: undefined,
    onLastPage: undefined
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...g.parameters?.docs?.source}}};const Co=["Default","WithFirstLastButtons","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{i as CursorPagination,p as CustomLabel,o as Default,g as EmptyState,r as FirstPage,a as LastPage,s as MiddlePage,t as WithFirstLastButtons,n as WithoutPageSizeOptions,Co as __namedExportsOrder,Fo as default};
