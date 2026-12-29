import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-BlM7CLkO.js";import{T as y}from"./TestRouter-Bi1yshMR.js";import{P as l}from"./PluginHeader-CzDC7yyW.js";import{C as p}from"./Container-BKSqk6iE.js";import{T as t}from"./Text-TjykRmch.js";import{B as j}from"./BUIProvider-Cytnwey5.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CAGuPtvf.js";import"./index-8GNOmm5-.js";import"./utils-DHEiC6Yn.js";import"./useObjectRef-BMvc92QP.js";import"./useCollection-DL3TbPvX.js";import"./CollectionBuilder-Bdbk-ANa.js";import"./filterDOMProps-B-YFMZb8.js";import"./openLink-Dq5Cq5iB.js";import"./Hidden-CU2OIGYY.js";import"./keyboard-D8hFKcOU.js";import"./getMetaValue-DlCq8zHr.js";import"./FocusScope-D1VNDE2X.js";import"./useEvent-DEZfI2fd.js";import"./useFocusRing-CNlkCidc.js";import"./I18nProvider-iNZ8Pw_I.js";import"./usePress-7sQkh8Cu.js";import"./textSelection-BsZlXkOW.js";import"./useControlledState-jPc9rnMy.js";import"./Link-B4ur44B9.js";import"./useLink-YvKtTwK6.js";import"./useHover-BwqHJ5XO.js";import"./useLocalizedStringFormatter-DAhqx-ib.js";import"./Button-Dv0bgW5D.js";import"./Label-D7q7qmGT.js";import"./useLabel-B__aqb2k.js";import"./useLabels-D0JVfXcn.js";import"./number-B4kw7ocd.js";import"./useButton-CWzEnuvk.js";import"./Menu-C-1sRs2n.js";import"./Autocomplete-miYb87o1.js";import"./useLoadMoreSentinel-CCv6Cbzt.js";import"./Input-LWM77R3i.js";import"./ListBox-qQHIPIOr.js";import"./SelectionIndicator-BWQQNcE_.js";import"./Separator-D4_uUk5d.js";import"./Text-DSlNOT5Z.js";import"./useListState-CltDFv6I.js";import"./Dialog-4Ze1qJsN.js";import"./Heading-BaAC8fxk.js";import"./useOverlayTriggerState-B6sPuOvO.js";import"./VisuallyHidden-BXh6VJBL.js";import"./animation-CBWG-fdc.js";import"./SearchField-B2gb1_8h.js";import"./FieldError-BDLbjLQk.js";import"./Form-k30rLOcx.js";import"./useFormValidation-CrFGdp23.js";import"./useTextField-B_pcdsTg.js";import"./useField-56w8EkjX.js";import"./useFormReset-BYbtmJ2F.js";import"./Virtualizer-Dr7WJi2a.js";import"./useFilter-CpnRDA7W.js";import"./getNodeText-BW8hq2BA.js";import"./BUIRoutingProvider-D-Vbw4ec.js";import"./Link-CTQx4k5_.js";import"./Tooltip-CwYpaTOP.js";import"./useTooltipTriggerState-C-b_CBIO.js";import"./VisuallyHidden-DTqVTFv3.js";import"./Tabs-CMUCx2pX.js";import"./useHasTabbableChild-DTYf7VVK.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
