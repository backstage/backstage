import{T as f}from"./TablePagination-BG-WUtQ2.js";import"./iframe-CwWUWm1g.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-C68pJqtT.js";import"./index-BPbKNnGu.js";import"./Select-BBom-AI4.js";import"./BUIRoutingProvider-DyDD-lQx.js";import"./openLink-Cbxvl05r.js";import"./Button-DN4is_lb.js";import"./utils-D7nbKrI_.js";import"./Label-DthpEucm.js";import"./Hidden-BUGSwUl5.js";import"./filterDOMProps-1jJ--V1S.js";import"./useLabel-T72Tfjzj.js";import"./useLabels-BoECRFNF.js";import"./number-Dh88PPGK.js";import"./I18nProvider-TPxM0BmI.js";import"./useButton-VDOwvPy8.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./getMetaValue-C3VdDk0h.js";import"./useFocusRing-G-yx658D.js";import"./useHover-Dh4ML6J6.js";import"./FieldError-CpWpVS-h.js";import"./Text-DQ-42SdM.js";import"./Form-B8guApj9.js";import"./useFormValidation-BC_osfdk.js";import"./ListBox-7EyFxvNG.js";import"./useCollection-4WwLtRtF.js";import"./CollectionBuilder-DMGXgG0x.js";import"./keyboard-BeX70i0V.js";import"./FocusScope-DITPxq4V.js";import"./useEvent-C0a_1MvS.js";import"./useControlledState-DAmgUGCS.js";import"./useLoadMoreSentinel-ByCQBI9R.js";import"./Autocomplete-CCMKYD0u.js";import"./useLocalizedStringFormatter-DuIk5TAx.js";import"./SelectionIndicator-CbIBjjCq.js";import"./Separator-BDd1c6Os.js";import"./useListState-FV-hLX9L.js";import"./Dialog-kRDylVN9.js";import"./Heading-DMLhF9OV.js";import"./useOverlayTriggerState-CWd1fJH4.js";import"./VisuallyHidden-D4Bh4sNW.js";import"./animation-BX7KC8Qw.js";import"./useField-2z1nt46U.js";import"./useFormReset-Clfh7wlV.js";import"./Input-CP_I9nIa.js";import"./SearchField-rDxwDfuP.js";import"./useTextField-DjnXxrU0.js";import"./useFilter-BZ5921JO.js";import"./useCollectionAdapter-CWU_m6WJ.js";import"./Avatar-TpCKKHP9.js";import"./Skeleton-Byuxgc-i.js";import"./FieldLabel-C1oxZHbC.js";import"./FieldError-B02escLR.js";import"./Popover-DzXLYsdu.js";import"./Text-DMNPg68o.js";import"./ButtonIcon-DclhHXHa.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
