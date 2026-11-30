import{T as P}from"./TablePagination-BMo88bKG.js";import"./iframe-DIzYURGG.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-FSePOMhg.js";import"./index-Sc6YPwut.js";import"./Select-n95AUimO.js";import"./BUIRoutingProvider-BiA2ICQv.js";import"./useFocusRing-TBIsaLVv.js";import"./Button-DrjIzIEp.js";import"./utils-FgNK-sm7.js";import"./Label-Ctqo5m3A.js";import"./Hidden-GK-Rjt_t.js";import"./useLabel-DdQ5fd5f.js";import"./useLabels-QXAi95_M.js";import"./number-DUPvdnAc.js";import"./I18nProvider-qljaVBei.js";import"./useButton-BWF_qycm.js";import"./usePress-CRR8KUrm.js";import"./textSelection-E3H70AVl.js";import"./getMetaValue-Bwz7Cfv8.js";import"./useHover-D7PZX99R.js";import"./FieldError-Dz1nxYLj.js";import"./Text-CI3B43TC.js";import"./Form-CTHDs5z1.js";import"./useFormValidation-BxEH0CKc.js";import"./ListBox-YCC9Dhdl.js";import"./useCollection-BGodZZwQ.js";import"./keyboard-CdOHRj_l.js";import"./FocusScope-ziO-L8fF.js";import"./useEvent-CviFQiuz.js";import"./useControlledState-CV0D2RHG.js";import"./useLoadMoreSentinel-dyMibPr5.js";import"./Autocomplete-BIIUzVdf.js";import"./useLocalizedStringFormatter-B_49vyGG.js";import"./SelectionIndicator-BH9Omm11.js";import"./useListState-DfqqpD7C.js";import"./Dialog-BbhrC2kI.js";import"./Heading-CuqtENwd.js";import"./useOverlayTriggerState-CnFofK7I.js";import"./VisuallyHidden-qp02tHbM.js";import"./animation-1Eru09Ur.js";import"./useField-CYgnpRXP.js";import"./useFormReset-BnP59B3r.js";import"./Input-D4_OaF__.js";import"./SearchField-hkx5WuIE.js";import"./useTextField-BJ6Jvvlh.js";import"./useFilter-Li8UvbFp.js";import"./useCollectionAdapter-FiYA3X2m.js";import"./Avatar-B63MdYwQ.js";import"./Skeleton-BZjK-g5w.js";import"./FieldLabel-vRMDGTYm.js";import"./FieldError-CiokE4UH.js";import"./Popover-CBzsahnz.js";import"./Text-B0Rz9kEX.js";import"./ButtonIcon-CfB9Gsdc.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
