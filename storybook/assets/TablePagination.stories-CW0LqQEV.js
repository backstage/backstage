import{T as f}from"./TablePagination-rsWeTYWL.js";import"./iframe-JKEAQgqv.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-CVQgzBmI.js";import"./index-CW48VUp-.js";import"./Select-CTvOUI-0.js";import"./BUIRoutingProvider-CCOoMphu.js";import"./openLink-BHuhiuNo.js";import"./Button-C_eHCUOn.js";import"./utils-CFEXL_oF.js";import"./Label-CLLdin76.js";import"./Hidden-hZYiuswn.js";import"./filterDOMProps-D3ytXdYl.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./number-Dz5LQf61.js";import"./I18nProvider-2GEg0x1u.js";import"./useButton-cYd91GN7.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./getMetaValue-CCmEcMF9.js";import"./useFocusRing-DwEcJWft.js";import"./useHover-Yg3evMYN.js";import"./FieldError-D4GRAI4b.js";import"./Text-BGViSGi6.js";import"./Form-Do7ti_K4.js";import"./useFormValidation-BZhTf37Q.js";import"./ListBox-DtmpcGRR.js";import"./useCollection-PbPNiA_G.js";import"./CollectionBuilder-BIIj-two.js";import"./keyboard-BIKt3saE.js";import"./FocusScope-pfJ5E8qS.js";import"./useEvent-yu4fs7K6.js";import"./useControlledState-Cl2jDhHE.js";import"./useLoadMoreSentinel-CRgzbA2W.js";import"./Autocomplete-Cys9DygV.js";import"./useLocalizedStringFormatter-BbX7vCf8.js";import"./SelectionIndicator-MdTW0FWx.js";import"./Separator-BRHS_vu1.js";import"./useListState-BPwMLB7c.js";import"./Dialog-BJfDaUlJ.js";import"./Heading-BjssqSaD.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./VisuallyHidden-BcA7TJRU.js";import"./animation-C1xTAfzJ.js";import"./useField-DM8VdVS4.js";import"./useFormReset-CKGR-EuH.js";import"./Input-CgifBNMi.js";import"./SearchField-DcZXyVIY.js";import"./useTextField-D9NV1u7S.js";import"./useFilter-Bg904LJB.js";import"./useCollectionAdapter-BQW5I6wN.js";import"./Avatar-DRv2Nhj3.js";import"./Skeleton-DOyi4pVh.js";import"./FieldLabel-BbIDdzLc.js";import"./FieldError-DmV3uMb5.js";import"./Popover-PEIAgOGw.js";import"./Text-Dmog7C75.js";import"./ButtonIcon-BtuvVURU.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
