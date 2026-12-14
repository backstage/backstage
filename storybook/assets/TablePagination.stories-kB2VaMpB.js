import{T as P}from"./TablePagination-VRXjSVQ7.js";import"./iframe-DrKxG0dR.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BNJU1xb9.js";import"./index-BCk-FOZk.js";import"./Select-Wucg0u--.js";import"./BUIRoutingProvider-DtNlCk5b.js";import"./useFocusRing-C3NXMVZ4.js";import"./Button-B0vw6L6Y.js";import"./utils-BUwAp83u.js";import"./Label-BxqZ_ZKL.js";import"./Hidden-B4gYX-5R.js";import"./useLabel-CBMsOdfj.js";import"./useLabels-Ct9DPrzm.js";import"./number-C8SvZ_4j.js";import"./I18nProvider-CdJl1RNs.js";import"./useButton-BxyQuR6G.js";import"./usePress-G_f-yGs3.js";import"./textSelection-YDVKlEcY.js";import"./getMetaValue-DdY_cRuP.js";import"./useHover-CX-PYKQV.js";import"./FieldError-YV87UuLz.js";import"./Text-C8pbo58h.js";import"./Form-COB716C3.js";import"./useFormValidation-B1BBUDNT.js";import"./ListBox-Brm34euU.js";import"./useCollection-uJYZIww1.js";import"./keyboard-B1A4pBUD.js";import"./FocusScope-DdcmrdL-.js";import"./useEvent-CwRPqqhp.js";import"./useControlledState-Dgwihqcq.js";import"./useLoadMoreSentinel-CHPUvq7z.js";import"./Autocomplete-CZwaVvUv.js";import"./useLocalizedStringFormatter-Bji2yebE.js";import"./SelectionIndicator-Ctq08056.js";import"./useListState-DXPsE8Wf.js";import"./Dialog-DGKsvmX4.js";import"./Heading-CKG61fu6.js";import"./useOverlayTriggerState-B1eRoG9l.js";import"./VisuallyHidden-3Slqelt0.js";import"./animation-BztxHqu0.js";import"./useField-CRTyxwFR.js";import"./useFormReset-cU290hqo.js";import"./Input-DY74WYnK.js";import"./SearchField-nLtlIyER.js";import"./useTextField-DaPgqyee.js";import"./useFilter-DtjQmeg0.js";import"./useCollectionAdapter-BZ4mKG3t.js";import"./Avatar-BbU_b8sy.js";import"./Skeleton-CAHFy4gB.js";import"./FieldLabel-YdxjYzmh.js";import"./FieldError-CuEJxGnY.js";import"./Popover-BOg06Qdv.js";import"./Text-B9jb5e0d.js";import"./ButtonIcon-3ROm8CN_.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
